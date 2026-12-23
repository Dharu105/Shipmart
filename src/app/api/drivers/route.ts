import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { driver, hub } from "@/db/schema";
import { ADMIN_ROLES } from "@/lib/data";
import { driverInput } from "@/lib/validation";
import { ApiError, readBody, route } from "@/lib/server/api";
import { createInvite, driversWithStats, memberByEmail, sendInviteEmail } from "@/lib/server/drivers";
import { requireMember } from "@/lib/server/viewer";

export const GET = route(async (req) => {
  const viewer = await requireMember(req.headers);
  return driversWithStats(viewer.companyId);
});

export const POST = route(async (req) => {
  const viewer = await requireMember(req.headers, ADMIN_ROLES);
  const input = await readBody(req, driverInput);
  if (input.hubId) {
    const [h] = await db.select({ id: hub.id }).from(hub).where(and(eq(hub.id, input.hubId), eq(hub.companyId, viewer.companyId)));
    if (!h) throw new ApiError(404, "Hub not found.");
  }
  const [clash] = await db.select({ id: driver.id }).from(driver)
    .where(and(eq(driver.companyId, viewer.companyId), eq(driver.vehicleNumber, input.vehicleNumber), eq(driver.active, true)));
  if (clash) throw new ApiError(409, "Another driver already uses that vehicle number.");

  const existing = input.email ? await memberByEmail(viewer.companyId, input.email) : null;
  const [row] = await db.insert(driver).values({ ...input, companyId: viewer.companyId, userId: existing?.userId ?? null }).returning();

  let invited = false;
  if (input.email && !existing) {
    await createInvite(db, viewer, input.email, "driver");
    invited = await sendInviteEmail(viewer, input.email, "a driver", req.nextUrl.origin);
  }
  return { driver: row, invited, linked: !!existing };
});
