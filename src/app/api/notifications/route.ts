import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { member, notification } from "@/db/schema";
import { route } from "@/lib/server/api";
import { requireMember } from "@/lib/server/viewer";

export const GET = route(async (req) => {
  const viewer = await requireMember(req.headers);
  const rows = await db.select().from(notification).where(eq(notification.companyId, viewer.companyId))
    .orderBy(desc(notification.createdAt)).limit(30);
  const readAt = viewer.notificationsReadAt?.getTime() ?? 0;
  return rows.map(({ companyId: _c, ...n }) => ({ ...n, read: n.createdAt.getTime() <= readAt }));
});

export const POST = route(async (req) => {
  const viewer = await requireMember(req.headers);
  await db.update(member).set({ notificationsReadAt: new Date() }).where(eq(member.userId, viewer.user.id));
});
