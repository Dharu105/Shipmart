import { and, asc, desc, eq, inArray, or, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/db";
import { bag, bagItem, hub, manifest, manifestBag, scanLog, shipment } from "@/db/schema";
import { ADMIN_ROLES } from "@/lib/data";
import { hubInput } from "@/lib/validation";
import { ApiError, readBody, route } from "@/lib/server/api";
import { selectShipments } from "@/lib/server/shipments";
import { requireMember } from "@/lib/server/viewer";

const own = (companyId: string, id: string) => and(eq(hub.id, id), eq(hub.companyId, companyId));

/** Everything happening at one hub: parcels on the floor, bags, manifests and scans. */
export const GET = route(async (req, { id }) => {
  const viewer = await requireMember(req.headers);
  const [here] = await db.select().from(hub).where(own(viewer.companyId, id));
  if (!here) throw new ApiError(404, "Hub not found.");
  const from = alias(hub, "from_hub"), to = alias(hub, "to_hub");

  const [parcels, bags, manifests, scans] = await Promise.all([
    selectShipments().where(and(eq(shipment.companyId, viewer.companyId), eq(shipment.currentHubId, id))).orderBy(asc(shipment.expectedDeliveryDate)),
    db.select({ bag, fromName: from.name, toName: to.name }).from(bag)
      .innerJoin(from, eq(from.id, bag.originHubId)).innerJoin(to, eq(to.id, bag.destinationHubId))
      .where(and(eq(bag.companyId, viewer.companyId), eq(bag.originHubId, id), inArray(bag.status, ["Open", "Sealed"])))
      .orderBy(desc(bag.createdAt)),
    db.select({ manifest, fromName: from.name, toName: to.name }).from(manifest)
      .innerJoin(from, eq(from.id, manifest.originHubId)).innerJoin(to, eq(to.id, manifest.destinationHubId))
      .where(and(eq(manifest.companyId, viewer.companyId), or(eq(manifest.originHubId, id), eq(manifest.destinationHubId, id))))
      .orderBy(desc(manifest.createdAt)).limit(25),
    db.select().from(scanLog).where(and(eq(scanLog.companyId, viewer.companyId), eq(scanLog.hubId, id))).orderBy(desc(scanLog.createdAt)).limit(20),
  ]);

  const bagIds = bags.map((b) => b.bag.id);
  const items = bagIds.length
    ? await db.select({ bagId: bagItem.bagId, shipmentId: shipment.id, trackingId: shipment.trackingId, city: shipment.receiverCity })
        .from(bagItem).innerJoin(shipment, eq(shipment.id, bagItem.shipmentId)).where(inArray(bagItem.bagId, bagIds))
    : [];
  const manifestIds = manifests.map((m) => m.manifest.id);
  const carried = manifestIds.length
    ? await db.select({ manifestId: manifestBag.manifestId, bagId: bag.id, code: bag.code, parcels: sql<number>`count(${bagItem.shipmentId})::int` })
        .from(manifestBag).innerJoin(bag, eq(bag.id, manifestBag.bagId)).leftJoin(bagItem, eq(bagItem.bagId, bag.id))
        .where(inArray(manifestBag.manifestId, manifestIds)).groupBy(manifestBag.manifestId, bag.id, bag.code)
    : [];

  return {
    hub: here,
    parcels,
    bags: bags.map(({ bag: b, ...names }) => ({
      ...b, ...names,
      items: items.filter((i) => i.bagId === b.id),
      onManifest: carried.some((c) => c.bagId === b.id),
    })),
    manifests: manifests.map(({ manifest: m, ...names }) => ({ ...m, ...names, bags: carried.filter((c) => c.manifestId === m.id) })),
    scans,
  };
});

export const PATCH = route(async (req, { id }) => {
  const viewer = await requireMember(req.headers, ADMIN_ROLES);
  const input = await readBody(req, hubInput);
  const [row] = await db.update(hub).set(input).where(own(viewer.companyId, id)).returning();
  if (!row) throw new ApiError(404, "Hub not found.");
  return row;
});

export const DELETE = route(async (req, { id }) => {
  const viewer = await requireMember(req.headers, ADMIN_ROLES);
  const [[parcels], [moving]] = await Promise.all([
    db.select({ n: sql<number>`count(*)::int` }).from(shipment).where(and(eq(shipment.companyId, viewer.companyId), eq(shipment.currentHubId, id))),
    db.select({ n: sql<number>`count(*)::int` }).from(manifest).where(and(eq(manifest.companyId, viewer.companyId), or(eq(manifest.originHubId, id), eq(manifest.destinationHubId, id)))),
  ]);
  if (parcels.n) throw new ApiError(409, "Move the parcels out of this hub first.");
  if (moving.n) throw new ApiError(409, "This hub has manifest history and can't be deleted.");
  const [row] = await db.delete(hub).where(own(viewer.companyId, id)).returning();
  if (!row) throw new ApiError(404, "Hub not found.");
});
