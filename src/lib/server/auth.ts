import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { APIError, createAuthMiddleware, getSessionFromCtx } from "better-auth/api";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { account, member, rateLimit, session, user, verification } from "@/db/schema";
import { authSecret, features } from "./config";
import { sendMail, template } from "./mail";
import { clearSignInLimits } from "./otp";

/** Endpoints a signed-in user may call before entering the emailed code. */
const BEFORE_OTP = [
  "/sign-in/email", "/sign-in/social", "/sign-up/email", "/sign-out", "/get-session", "/callback/:id",
  "/request-password-reset", "/reset-password", "/reset-password/:token", "/ok", "/error",
];

function baseURL() {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/+$/, "");
  const hosts = [process.env.VERCEL_PROJECT_PRODUCTION_URL, process.env.VERCEL_BRANCH_URL, process.env.VERCEL_URL]
    .filter((h): h is string => !!h);
  if (process.env.NODE_ENV !== "production") hosts.push("localhost:*", "127.0.0.1:*", "*.e2b.app");
  const production = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return hosts.length ? { allowedHosts: hosts, protocol: "auto" as const, fallback: production ? `https://${production}` : undefined } : undefined;
}

function createAuth() {
  // Needed only when the app is shown inside another site's frame (e.g. a hosted preview).
  const crossSite = process.env.COOKIE_CROSS_SITE === "1";

  return betterAuth({
    appName: "ShipSmart 360",
    baseURL: baseURL(),
    secret: authSecret(),
    database: drizzleAdapter(db, { provider: "pg", schema: { user, session, account, verification, rateLimit } }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user: u, url }) => {
        await sendMail(template({
          to: u.email,
          subject: "Reset your ShipSmart 360 password",
          heading: "Reset your password",
          lines: ["Use the button below to choose a new password. The link works for 1 hour.", "If you didn't ask for this, you can ignore this email."],
          link: { label: "Choose a new password", url },
        }));
      },
      // Following the emailed link proves the person owns the address.
      onPasswordReset: async ({ user: u }) => {
        await db.update(user).set({ emailVerified: true }).where(eq(user.id, u.id));
        await clearSignInLimits(u.email);
      },
    },
    socialProviders: features().google
      ? { google: { clientId: process.env.GOOGLE_CLIENT_ID!, clientSecret: process.env.GOOGLE_CLIENT_SECRET!, prompt: "select_account" } }
      : {},
    session: {
      expiresIn: 60 * 60 * 24 * 7,
      updateAge: 60 * 60 * 24,
      additionalFields: { otpVerifiedAt: { type: "date", required: false, input: false } },
    },
    rateLimit: { storage: "database" },
    advanced: {
      database: { generateId: () => crypto.randomUUID() },
      defaultCookieAttributes: crossSite ? { sameSite: "none", secure: true, partitioned: true } : undefined,
    },
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        // An unverified sign-up owns no data, so signing up again simply replaces it.
        if (ctx.path === "/sign-up/email") {
          const email = typeof ctx.body?.email === "string" ? ctx.body.email.toLowerCase() : "";
          if (!email) return;
          const [existing] = await db.select({ id: user.id, verified: user.emailVerified, company: member.companyId })
            .from(user).leftJoin(member, eq(member.userId, user.id)).where(eq(user.email, email)).limit(1);
          if (existing && !existing.verified && !existing.company) await db.delete(user).where(eq(user.id, existing.id));
          return;
        }
        // Without the emailed code, a session cannot change the account in any way.
        if (BEFORE_OTP.includes(ctx.path)) return;
        const current = await getSessionFromCtx(ctx);
        if (current && !(current.session as { otpVerifiedAt?: Date | null }).otpVerifiedAt) {
          throw new APIError("FORBIDDEN", { message: "Enter the sign-in code sent to your email first." });
        }
      }),
    },
    plugins: [nextCookies()],
  });
}

let instance: ReturnType<typeof createAuth> | undefined;

/** Created on first use so that building the app never needs secrets. */
export const getAuth = () => (instance ??= createAuth());
