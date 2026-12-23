import { and, asc, eq, gt } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { invite, member, user } from "@/db/schema";
import { ADMIN_ROLES } from "@/lib/data";
import { ApiError, readBody, route } from "@/lib/server/api";
import { createInvite, memberByEmail, sendInviteEmail } from "@/lib/server/drivers";
import { requireMember } from "@/lib/server/viewer";

export const GET = route(async (req) => {
  const viewer = await requireMember(req.headers);
  const [members, invites] = await Promise.all([
    db.select({ userId: member.userId, role: member.role, joinedAt: member.createdAt, name: user.name, email: user.email })
      .from(member).innerJoin(user, eq(user.id, member.userId)).where(eq(member.companyId, viewer.companyId)).orderBy(asc(member.createdAt)),
    db.select().from(invite).where(and(eq(invite.companyId, viewer.companyId), gt(invite.expiresAt, new Date()))).orderBy(asc(invite.createdAt)),
  ]);
  return { members, invites };
});

const body = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address")),
  role: z.enum(["manager", "staff", "driver"]),
});

export const POST = route(async (req) => {
  const viewer = await requireMember(req.headers, ADMIN_ROLES);
  const { email, role } = await readBody(req, body);
  if (role === "manager" && viewer.role !== "owner") throw new ApiError(403, "Only the owner can invite managers.");
  if (await memberByEmail(viewer.companyId, email)) throw new ApiError(409, "They're already on your team.");
  await createInvite(db, viewer, email, role);
  const emailed = await sendInviteEmail(viewer, email, role === "staff" ? "operations staff" : `a ${role}`, req.nextUrl.origin);
  return { emailed };
});
