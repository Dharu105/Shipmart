import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { driver, shipment } from "@/db/schema";
import { isClosed } from "@/lib/data";
import { ApiError, readBody, route } from "@/lib/server/api";
import { appendEvent } from "@/lib/server/events";
import { lockShipment, notify } from "@/lib/server/shipments";
import { requireMember } from "@/lib/server/viewer";

const body = z.object({
  assignments: z.array(z.object({ shipmentId: z.string(), driverId: z.string() })).min(1, "Nothing to assign").max(500),
});

export const POST = route(async (req) => {
  const viewer = await requireMember(req.headers);
  const { assignments } = await readBody(req, body);
  const drivers = await db.select().from(driver).where(and(eq(driver.companyId, viewer.companyId), eq(driver.active, true)));
  const byId = new Map(drivers.map((d) => [d.id, d]));

  const assigned = await db.transaction(async (tx) => {
    let count = 0;
    // A stable lock order prevents two people assigning at once from deadlocking.
    for (const a of [...assignments].sort((x, y) => x.shipmentId.localeCompare(y.shipmentId))) {
      const d = byId.get(a.driverId);
      if (!d) throw new ApiError(404, "Driver not found.");
      const current = await lockShipment(tx, viewer.companyId, a.shipmentId);
      if (isClosed(current.status) || current.driverId === d.id) continue;
      await tx.update(shipment).set({ driverId: d.id, updatedAt: new Date() }).where(eq(shipment.id, current.id));
      await appendEvent(tx, current, { type: "assigned", source: "staff", actorName: viewer.user.name, message: `Assigned to ${d.name}` });
      count++;
    }
    if (count) await notify(tx, viewer.companyId, "info", "Parcels assigned", `${count} parcel${count === 1 ? "" : "s"} assigned to drivers`);
    return count;
  });
  return { assigned };
});
