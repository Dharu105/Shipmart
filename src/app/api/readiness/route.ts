import { and, asc, eq, inArray, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import { exceptionCase, hub, shipment } from "@/db/schema";
import { pinMatchesState, todayIST } from "@/lib/data";
import { route } from "@/lib/server/api";
import { selectShipments } from "@/lib/server/shipments";
import { requireMember } from "@/lib/server/viewer";

/** A pre-dispatch checklist for every parcel waiting to move. Each check reads real fields. */
export const GET = route(async (req) => {
  const viewer = await requireMember(req.headers);
  const [waiting, open, [{ hubs }]] = await Promise.all([
    selectShipments().where(and(eq(shipment.companyId, viewer.companyId), inArray(shipment.status, ["Booked", "Picked Up", "At Hub", "Delivery Failed"])))
      .orderBy(asc(shipment.expectedDeliveryDate)).limit(300),
    db.select({ shipmentId: exceptionCase.shipmentId, category: exceptionCase.category }).from(exceptionCase)
      .where(and(eq(exceptionCase.companyId, viewer.companyId), ne(exceptionCase.status, "Resolved"))),
    db.select({ hubs: sql<number>`count(*)::int` }).from(hub).where(eq(hub.companyId, viewer.companyId)),
  ]);
  const today = todayIST();

  return waiting.map((s) => {
    const issue = open.find((e) => e.shipmentId === s.id);
    const checks = [
      { label: "Driver assigned", ok: !!s.driverId, fix: "Assign a driver in Dispatch" },
      { label: "PIN codes match their states", ok: pinMatchesState(s.senderPincode, s.senderState) && pinMatchesState(s.receiverPincode, s.receiverState), fix: "Confirm the PIN code with the customer" },
      { label: "Delivery address is detailed", ok: s.receiverAddress.length >= 15, fix: "Add house number, street or landmark" },
      { label: "Receiver can get a delivery code", ok: !viewer.company.prefs.requireDeliveryOtp || !!s.receiverEmail, fix: "Add the receiver's email" },
      { label: "On schedule", ok: s.expectedDeliveryDate >= today, fix: "Already past the expected date" },
      { label: "No open exception", ok: !issue, fix: issue ? `Resolve: ${issue.category}` : "" },
      ...(hubs ? [{ label: "Destination hub set", ok: !!s.destinationHubId, fix: "No hub serves this city or PIN area" }] : []),
    ];
    return {
      id: s.id, trackingId: s.trackingId, status: s.status, service: s.service, from: s.senderCity, to: s.receiverCity,
      expected: s.expectedDeliveryDate, checks, score: Math.round((checks.filter((c) => c.ok).length / checks.length) * 100),
    };
  }).sort((a, b) => a.score - b.score);
});
