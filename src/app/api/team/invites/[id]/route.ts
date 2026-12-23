import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { invite } from "@/db/schema";
import { ADMIN_ROLES } from "@/lib/data";
import { ApiError, route } from "@/lib/server/api";
import { requireMember } from "@/lib/server/viewer";

export const DELETE = route(async (req, { id }) => {
  const viewer = await requireMember(req.headers, ADMIN_ROLES);
  const [row] = await db.delete(invite).where(and(eq(invite.id, id), eq(invite.companyId, viewer.companyId))).returning();
  if (!row) throw new ApiError(404, "Invitation not found.");
});
