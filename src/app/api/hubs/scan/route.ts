import { and, eq, or } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { hub, scanLog, shipment } from "@/db/schema";
import { NEXT_STATUSES, isClosed, type Status } from "@/lib/data";
import { ApiError, readBody, route } from "@/lib/server/api";
import { appendEvent } from "@/lib/server/events";
import { applyStatus, lockShipment } from "@/lib/server/shipments";
import { requireMember } from "@/lib/server/viewer";

const body = z.object({ hubId: z.string(), code: z.string().trim().min(1, "Scan or type a tracking ID").max(60) });

/** Records that a parcel has physically arrived at a hub. */
export const POST = route(async (req) => {
  const viewer = await requireMember(req.headers);
  const { hubId, code } = await readBody(req, body);
  const [here] = await db.select().from(hub).where(and(eq(hub.id, hubId), eq(hub.companyId, viewer.companyId)));
  if (!here) throw new ApiError(404, "Hub not found.");
  const ref = code.toUpperCase();

  return db.transaction(async (tx) => {
    const log = async (result: "ok" | "duplicate" | "rejected", detail: string, shipmentId?: string) => {
      await tx.insert(scanLog).values({ companyId: viewer.companyId, hubId, shipmentId, code: ref, result, detail, actorName: viewer.user.name });
      return { result, detail };
    };
    const [found] = await tx.select({ id: shipment.id }).from(shipment)
      .where(and(eq(shipment.companyId, viewer.companyId), or(eq(shipment.trackingId, ref), eq(shipment.courierTrackingNumber, code)))).limit(1);
    if (!found) return log("rejected", "No parcel with this number");
    const current = await lockShipment(tx, viewer.companyId, found.id);
    if (isClosed(current.status)) return log("rejected", `Parcel is already ${current.status.toLowerCase()}`, current.id);
    if (current.currentHubId === hubId) return log("duplicate", "Already scanned in here", current.id);

    const event = { source: "hub" as const, actorName: viewer.user.name, location: `${here.name}, ${here.city}`, message: `Arrived at ${here.name}` };
    if (NEXT_STATUSES[current.status as Status]?.includes("At Hub")) await applyStatus(tx, current, "At Hub", { ...event, type: "scan" });
    else await appendEvent(tx, current, { ...event, type: "scan" });
    await tx.update(shipment).set({ currentHubId: hubId, updatedAt: new Date() }).where(eq(shipment.id, current.id));
    return log("ok", `${current.receiverCity} · ${current.service}`, current.id);
  });
});
