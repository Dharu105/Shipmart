import "server-only";
import { and, eq, gt, lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { otpCode, otpThrottle, session, user } from "@/db/schema";
import { ApiError } from "./api";
import { codeMatches, hashCode, newCode } from "./codes";
import { MailNotConfiguredError, sendMail, template } from "./mail";

const TTL_MS = 10 * 60_000;
const COOLDOWN_MS = 30_000;
const MAX_ATTEMPTS = 5;
const MAX_SENDS_PER_HOUR = 10;
const MAX_ATTEMPTS_PER_HOUR = 15;

type Who = { sessionId: string; user: { id: string; email: string } };

/** Adds one to this email's hourly counter and returns the new total. */
async function count(email: string, field: "sends" | "attempts") {
  const now = new Date();
  const thisHour = sql`${otpThrottle.windowStart} > ${new Date(now.getTime() - 3_600_000).toISOString()}::timestamptz`;
  const add = { sends: field === "sends" ? 1 : 0, attempts: field === "attempts" ? 1 : 0 };
  const [row] = await db.insert(otpThrottle).values({ email, windowStart: now, ...add }).onConflictDoUpdate({
    target: otpThrottle.email,
    set: {
      windowStart: sql`case when ${thisHour} then ${otpThrottle.windowStart} else ${now.toISOString()}::timestamptz end`,
      sends: sql`(case when ${thisHour} then ${otpThrottle.sends} else 0 end) + ${add.sends}::int`,
      attempts: sql`(case when ${thisHour} then ${otpThrottle.attempts} else 0 end) + ${add.attempts}::int`,
    },
  }).returning();
  return row[field];
}

export const clearSignInLimits = (email: string) => db.delete(otpThrottle).where(eq(otpThrottle.email, email));

/** Emails a sign-in code. With `auto`, an unexpired code that was already sent is left in place. */
export async function sendSignInCode({ sessionId, user: u }: Who, auto: boolean) {
  const now = Date.now();
  const [existing] = await db.select().from(otpCode).where(eq(otpCode.sessionId, sessionId));
  const wait = () => Math.max(1, Math.ceil((existing!.lastSentAt.getTime() + COOLDOWN_MS - Date.now()) / 1000));
  if (existing && existing.expiresAt.getTime() > now) {
    if (auto) return { sent: false, retryAfter: Math.max(0, wait()) };
    if (now - existing.lastSentAt.getTime() < COOLDOWN_MS) throw new ApiError(429, `Please wait ${wait()} seconds before asking for another code.`);
  }

  if ((await count(u.email, "sends")) > MAX_SENDS_PER_HOUR) throw new ApiError(429, "Too many codes requested. Please try again in an hour.");

  const code = newCode();
  const values = {
    sessionId, userId: u.id, codeHash: hashCode(sessionId, code), expiresAt: new Date(now + TTL_MS),
    attempts: 0, lastSentAt: new Date(now),
  };
  // Claim the send first so two simultaneous requests can't email two different codes.
  const claimed = await db.insert(otpCode).values(values).onConflictDoUpdate({
    target: otpCode.sessionId,
    set: values,
    setWhere: lt(otpCode.lastSentAt, new Date(now - 3_000)),
  }).returning({ sessionId: otpCode.sessionId });
  if (!claimed.length) return { sent: false, retryAfter: COOLDOWN_MS / 1000 };

  try {
    await sendMail(template({
      to: u.email,
      subject: `${code} is your ShipSmart 360 sign-in code`,
      heading: "Your sign-in code",
      lines: ["Enter this code to finish signing in. It expires in 10 minutes.", "If you didn't try to sign in, change your password."],
      code,
    }));
  } catch (error) {
    await db.update(otpCode).set({ expiresAt: new Date(0), lastSentAt: new Date(0) }).where(eq(otpCode.sessionId, sessionId));
    if (error instanceof MailNotConfiguredError) throw error;
    console.error("Sign-in code email failed:", (error as Error).message);
    throw new ApiError(502, "We couldn't send the email. Please try again in a moment.");
  }
  return { sent: true, retryAfter: COOLDOWN_MS / 1000 };
}

export async function verifySignInCode({ sessionId, user: u }: Who, code: string) {
  if ((await count(u.email, "attempts")) > MAX_ATTEMPTS_PER_HOUR) throw new ApiError(429, "Too many tries. Wait an hour, or reset your password.");
  // Count the attempt atomically before comparing, so parallel guesses can't exceed the limit.
  const [row] = await db.update(otpCode).set({ attempts: sql`${otpCode.attempts} + 1` })
    .where(and(eq(otpCode.sessionId, sessionId), lt(otpCode.attempts, MAX_ATTEMPTS), gt(otpCode.expiresAt, new Date())))
    .returning();
  if (!row) throw new ApiError(400, "That code has expired or was tried too many times. Request a new one.");
  if (!codeMatches(sessionId, code, row.codeHash)) {
    const left = MAX_ATTEMPTS - row.attempts;
    throw new ApiError(400, left > 0 ? `Incorrect code. ${left} ${left === 1 ? "attempt" : "attempts"} left.` : "Incorrect code. Request a new one.");
  }
  await db.transaction(async (tx) => {
    await tx.update(session).set({ otpVerifiedAt: new Date() }).where(eq(session.id, sessionId));
    await tx.update(user).set({ emailVerified: true }).where(eq(user.id, u.id));
    await tx.delete(otpCode).where(eq(otpCode.sessionId, sessionId));
    await tx.delete(otpThrottle).where(eq(otpThrottle.email, u.email));
  });
}
