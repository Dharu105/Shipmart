import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { driver, hub, shipment } from "@/db/schema";
import { ADMIN_ROLES, DRIVER_STATUSES, OFFICE_ROLES } from "@/lib/data";
import { driverInput } from "@/lib/validation";
import { ApiError, readBody, route } from "@/lib/server/api";
import { memberByEmail } from "@/lib/server/drivers";
import { appendEvent } from "@/lib/server/events";
import { requireMember } from "@/lib/server/viewer";

const own = (companyId: string, id: string) => and(eq(driver.id, id), eq(driver.companyId, companyId), eq(driver.active, true));

export const PATCH = route(async (req, { id }) => {
  const viewer = await requireMember(req.headers, OFFICE_ROLES);
  const raw = await readBody(req, z.record(z.string(), z.unknown()));

  // Anyone in the office may change availability; other details need a manager.
  if (Object.keys(raw).length === 1 && "status" in raw) {
    const status = z.enum(DRIVER_STATUSES).parse(raw.status);
    const [row] = await db.update(driver).set({ status }).where(own(viewer.companyId, id)).returning();
    if (!row) throw new ApiError(404, "Driver not found.");
    return row;
  }
  if (!ADMIN_ROLES.includes(viewer.role)) throw new ApiError(403, "Only owners and managers can edit drivers.");
  const input = driverInput.parse(raw);
  if (input.hubId) {
    const [h] = await db.select({ id: hub.id }).from(hub).where(and(eq(hub.id, input.hubId), eq(hub.companyId, viewer.companyId)));
    if (!h) throw new ApiError(404, "Hub not found.");
  }
  const existing = input.email ? await memberByEmail(viewer.companyId, input.email) : null;
  const [row] = await db.update(driver).set({ ...input, ...(existing ? { userId: existing.userId } : {}) })
    .where(own(viewer.companyId, id)).returning();
  if (!row) throw new ApiError(404, "Driver not found.");
  return row;
});

export const DELETE = route(async (req, { id }) => {
  const viewer = await requireMember(req.headers, ADMIN_ROLES);
  await db.transaction(async (tx) => {
    const [row] = await tx.update(driver).set({ active: false, userId: null }).where(own(viewer.companyId, id)).returning();
    if (!row) throw new ApiError(404, "Driver not found.");
    const open = await tx.select({ id: shipment.id, companyId: shipment.companyId }).from(shipment)
      .where(and(eq(shipment.driverId, id), sql`${shipment.status} not in ('Delivered','Returned','Cancelled')`));
    for (const s of open) {
      await tx.update(shipment).set({ driverId: null, updatedAt: new Date() }).where(eq(shipment.id, s.id));
      await appendEvent(tx, s, { type: "assigned", source: "staff", actorName: viewer.user.name, message: "Driver unassigned" });
    }
  });
});
