import { and, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { bag, bagItem, manifestBag, shipment } from "@/db/schema";
import { isClosed } from "@/lib/data";
import { ApiError, readBody, route } from "@/lib/server/api";
import { requireMember } from "@/lib/server/viewer";

const body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("add"), code: z.string().trim().min(1, "Scan or type a tracking ID").max(60) }),
  z.object({ action: z.literal("remove"), shipmentId: z.string() }),
  z.object({ action: z.literal("seal"), sealNo: z.string().trim().min(1, "Enter the seal number").max(40) }),
]);

export const PATCH = route(async (req, { id }) => {
  const viewer = await requireMember(req.headers);
  const input = await readBody(req, body);

  await db.transaction(async (tx) => {
    const [current] = await tx.select().from(bag).where(and(eq(bag.id, id), eq(bag.companyId, viewer.companyId))).for("update");
    if (!current) throw new ApiError(404, "Bag not found.");
    if (current.status !== "Open") throw new ApiError(409, "This bag is already sealed.");

    if (input.action === "add") {
      const [parcel] = await tx.select().from(shipment)
        .where(and(eq(shipment.companyId, viewer.companyId), eq(shipment.trackingId, input.code.toUpperCase()))).for("update");
      if (!parcel) throw new ApiError(404, "No parcel with this tracking ID.");
      if (isClosed(parcel.status) || parcel.currentHubId !== current.originHubId) throw new ApiError(409, "Scan this parcel into this hub before bagging it.");
      const [elsewhere] = await tx.select({ code: bag.code }).from(bagItem).innerJoin(bag, eq(bag.id, bagItem.bagId))
        .where(and(eq(bagItem.shipmentId, parcel.id), inArray(bag.status, ["Open", "Sealed", "Dispatched"])));
      if (elsewhere) throw new ApiError(409, `Already in ${elsewhere.code}.`);
      await tx.insert(bagItem).values({ bagId: id, shipmentId: parcel.id });
    } else if (input.action === "remove") {
      await tx.delete(bagItem).where(and(eq(bagItem.bagId, id), eq(bagItem.shipmentId, input.shipmentId)));
    } else {
      const [{ n }] = await tx.select({ n: sql<number>`count(*)::int` }).from(bagItem).where(eq(bagItem.bagId, id));
      if (!n) throw new ApiError(409, "Add at least one parcel before sealing.");
      await tx.update(bag).set({ status: "Sealed", sealNo: input.sealNo, sealedAt: new Date() }).where(eq(bag.id, id));
    }
  });
});

export const DELETE = route(async (req, { id }) => {
  const viewer = await requireMember(req.headers);
  await db.transaction(async (tx) => {
    const [current] = await tx.select().from(bag).where(and(eq(bag.id, id), eq(bag.companyId, viewer.companyId))).for("update");
    if (!current) throw new ApiError(404, "Bag not found.");
    const [listed] = await tx.select().from(manifestBag).where(eq(manifestBag.bagId, id));
    if (listed || !["Open", "Sealed"].includes(current.status)) throw new ApiError(409, "This bag is on a manifest.");
    await tx.delete(bag).where(eq(bag.id, id));
  });
});
