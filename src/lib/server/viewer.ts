import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { company, member } from "@/db/schema";
import { OFFICE_ROLES, type Role } from "@/lib/data";
import { DEFAULT_RATE_CARD } from "@/lib/pricing";
import { ApiError } from "./api";
import { getAuth } from "./auth";

export const DEFAULT_PREFS = { emailBookingConfirmation: true, emailStatusUpdates: true, requireDeliveryOtp: true, requirePodPhoto: false };

export async function getSession(headers: Headers) {
  const data = await getAuth().api.getSession({ headers });
  if (!data) return null;
  return {
    sessionId: data.session.id,
    otpVerified: !!(data.session as { otpVerifiedAt?: Date | null }).otpVerifiedAt,
    user: { id: data.user.id, name: data.user.name, email: data.user.email },
  };
}

export async function getMembership(userId: string) {
  const [row] = await db.select({ member, company }).from(member)
    .innerJoin(company, eq(company.id, member.companyId)).where(eq(member.userId, userId)).limit(1);
  if (!row) return null;
  return {
    role: row.member.role as Role,
    notificationsReadAt: row.member.notificationsReadAt,
    company: { ...row.company, rateCard: row.company.rateCard ?? DEFAULT_RATE_CARD, prefs: { ...DEFAULT_PREFS, ...row.company.prefs } },
  };
}

/** A session that has passed the emailed code, whether or not it belongs to a company yet. */
export async function requireUser(headers: Headers) {
  const s = await getSession(headers);
  if (!s) throw new ApiError(401, "Please sign in.");
  if (!s.otpVerified) throw new ApiError(401, "Enter the sign-in code sent to your email first.");
  return s;
}

/**
 * The gate for all company data. Every query made on behalf of the returned viewer
 * must filter by `viewer.companyId`.
 */
export async function requireMember(headers: Headers, roles: readonly Role[] = OFFICE_ROLES) {
  const s = await requireUser(headers);
  const m = await getMembership(s.user.id);
  if (!m) throw new ApiError(403, "Set up or join a company first.");
  if (!roles.includes(m.role)) throw new ApiError(403, "Your role doesn't allow this action.");
  return { ...s, ...m, companyId: m.company.id };
}

export type Viewer = Awaited<ReturnType<typeof requireMember>>;
