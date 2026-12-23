import { and, asc, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db, type Tx } from "@/db";
import { bag, bagItem, hub, manifest, manifestBag, shipment } from "@/db/schema";
import { NEXT_STATUSES, isClosed, plural, type Status } from "@/lib/data";
import { ApiError, readBody, route } from "@/lib/server/api";
import { appendEvent, type EventInput } from "@/lib/server/events";
import { applyStatus, lockShipment, notify } from "@/lib/server/shipments";
import { requireMember } from "@/lib/server/viewer";

const body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("add-bag"), bagId: z.string() }),
  z.object({ action: z.literal("remove-bag"), bagId: z.string() }),
  z.object({ action: z.literal("dispatch") }),
  z.object({ action: z.literal("arrive") }),
]);

/** Applies one movement to every open parcel carried on the manifest. */
async function moveParcels(tx: Tx, companyId: string, manifestId: string, to: Status, event: Omit<EventInput, "type" | "status">, hubId: string | null) {
  const items = await tx.select({ id: bagItem.shipmentId }).from(manifestBag)
    .innerJoin(bagItem, eq(bagItem.bagId, manifestBag.bagId)).where(eq(manifestBag.manifestId, manifestId)).orderBy(asc(bagItem.shipmentId));
  for (const item of items) {
    const current = await lockShipment(tx, companyId, item.id);
    if (isClosed(current.status)) continue;
    if (NEXT_STATUSES[current.status as Status]?.includes(to)) await applyStatus(tx, current, to, { ...event, type: "scan" });
    else await appendEvent(tx, current, { ...event, type: "scan" });
    await tx.update(shipment).set({ currentHubId: hubId, updatedAt: new Date() }).where(eq(shipment.id, item.id));
  }
  return items.length;
}

export const PATCH = route(async (req, { id }) => {
  const viewer = await requireMember(req.headers);
  const input = await readBody(req, body);

  await db.transaction(async (tx) => {
    const [current] = await tx.select().from(manifest).where(and(eq(manifest.id, id), eq(manifest.companyId, viewer.companyId))).for("update");
    if (!current) throw new ApiError(404, "Manifest not found.");
    const carried = await tx.select({ id: bag.id, status: bag.status }).from(manifestBag)
      .innerJoin(bag, eq(bag.id, manifestBag.bagId)).where(eq(manifestBag.manifestId, id));
    const hubs = await tx.select().from(hub).where(inArray(hub.id, [current.originHubId, current.destinationHubId]));
    const from = hubs.find((h) => h.id === current.originHubId)!;
    const to = hubs.find((h) => h.id === current.destinationHubId)!;
    const event = { source: "hub" as const, actorName: viewer.user.name };

    if (input.action === "add-bag" || input.action === "remove-bag") {
      if (current.status !== "Draft") throw new ApiError(409, "This manifest has already left.");
      if (input.action === "remove-bag") {
        await tx.delete(manifestBag).where(and(eq(manifestBag.manifestId, id), eq(manifestBag.bagId, input.bagId)));
        return;
      }
      const [b] = await tx.select().from(bag).where(and(eq(bag.id, input.bagId), eq(bag.companyId, viewer.companyId))).for("update");
      if (!b) throw new ApiError(404, "Bag not found.");
      if (b.status !== "Sealed") throw new ApiError(409, "Seal the bag first.");
      if (b.originHubId !== current.originHubId || b.destinationHubId !== current.destinationHubId) throw new ApiError(409, "That bag is for a different route.");
      await tx.insert(manifestBag).values({ manifestId: id, bagId: b.id });
    } else if (input.action === "dispatch") {
      if (current.status !== "Draft") throw new ApiError(409, "This manifest has already left.");
      if (!carried.length) throw new ApiError(409, "Add a sealed bag first.");
      await tx.update(manifest).set({ status: "Dispatched", departedAt: new Date() }).where(eq(manifest.id, id));
      await tx.update(bag).set({ status: "Dispatched" }).where(inArray(bag.id, carried.map((b) => b.id)));
      const n = await moveParcels(tx, viewer.companyId, id, "In Transit", { ...event, location: `${from.name}, ${from.city}`, message: `Left ${from.name} for ${to.name} (${current.code})` }, null);
      await notify(tx, viewer.companyId, "info", `${current.code} dispatched`, `${plural(n, "parcel")} from ${from.name} to ${to.name}`);
    } else {
      if (current.status !== "Dispatched") throw new ApiError(409, "Only a dispatched manifest can arrive.");
      await tx.update(manifest).set({ status: "Arrived", arrivedAt: new Date() }).where(eq(manifest.id, id));
      await tx.update(bag).set({ status: "Received" }).where(inArray(bag.id, carried.map((b) => b.id)));
      const n = await moveParcels(tx, viewer.companyId, id, "At Hub", { ...event, location: `${to.name}, ${to.city}`, message: `Arrived at ${to.name} (${current.code})` }, to.id);
      await notify(tx, viewer.companyId, "success", `${current.code} arrived`, `${plural(n, "parcel")} received at ${to.name}`);
    }
  });
});
