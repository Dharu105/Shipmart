import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { driver, member, session } from "@/db/schema";
import { ROLES } from "@/lib/data";
import { ApiError, readBody, route } from "@/lib/server/api";
import { requireMember } from "@/lib/server/viewer";

const own = (companyId: string, userId: string) => and(eq(member.userId, userId), eq(member.companyId, companyId));

export const PATCH = route(async (req, { id }) => {
  const viewer = await requireMember(req.headers, ["owner"]);
  const { role } = await readBody(req, z.object({ role: z.enum(ROLES) }));
  if (id === viewer.user.id) throw new ApiError(409, "You can't change your own role.");
  const [row] = await db.update(member).set({ role }).where(own(viewer.companyId, id)).returning();
  if (!row) throw new ApiError(404, "Team member not found.");
});

export const DELETE = route(async (req, { id }) => {
  const viewer = await requireMember(req.headers, ["owner"]);
  if (id === viewer.user.id) throw new ApiError(409, "You can't remove yourself.");
  await db.transaction(async (tx) => {
    const [row] = await tx.delete(member).where(own(viewer.companyId, id)).returning();
    if (!row) throw new ApiError(404, "Team member not found.");
    await tx.update(driver).set({ userId: null }).where(and(eq(driver.userId, id), eq(driver.companyId, viewer.companyId)));
    await tx.delete(session).where(eq(session.userId, id));
  });
});
