import "server-only";
import { and, asc, eq, getTableColumns, ne, sql } from "drizzle-orm";
import type { z } from "zod";
import { db, type Tx } from "@/db";
import { company, deliveryOtp, driver, exceptionCase, hub, notification, shipment } from "@/db/schema";
import { NEXT_STATUSES, SLA_HOURS, formatDate, type Severity, type Status } from "@/lib/data";
import { expectedDelivery, quote } from "@/lib/pricing";
import type { shipmentInput } from "@/lib/validation";
import { ApiError } from "./api";
import { hashCode, newCode, randomRef } from "./codes";
import { appUrl } from "./config";
import { appendEvent, firstEvents, type EventInput } from "./events";
import { template, trySendMail } from "./mail";
import type { Viewer } from "./viewer";

export type ShipmentRecord = typeof shipment.$inferSelect;
export type HubRecord = typeof hub.$inferSelect;

export async function notify(tx: Tx | typeof db, companyId: string, type: "info" | "success" | "warning" | "error", title: string, body: string, trackingId?: string) {
  await tx.insert(notification).values({ companyId, type, title, body, trackingId });
}

/* --------------------------------- Read ----------------------------------- */

export const shipmentColumns = {
  ...getTableColumns(shipment),
  driverName: driver.name,
  currentHubName: hub.name,
};

export const selectShipments = () =>
  db.select(shipmentColumns).from(shipment)
    .leftJoin(driver, eq(driver.id, shipment.driverId))
    .leftJoin(hub, eq(hub.id, shipment.currentHubId));

/** The signed-in user's driver profile, if they have one. */
export async function ownDriverProfile(viewer: Viewer) {
  const [row] = await db.select().from(driver)
    .where(and(eq(driver.companyId, viewer.companyId), eq(driver.userId, viewer.user.id), eq(driver.active, true))).limit(1);
  return row ?? null;
}

/** Loads one shipment within the viewer's company. Drivers only see parcels assigned to them. */
export async function findShipment(viewer: Viewer, id: string) {
  const [row] = await selectShipments().where(and(eq(shipment.id, id), eq(shipment.companyId, viewer.companyId))).limit(1);
  if (!row) throw new ApiError(404, "Shipment not found.");
  if (viewer.role === "driver") {
    const me = await ownDriverProfile(viewer);
    if (!me || row.driverId !== me.id) throw new ApiError(404, "Shipment not found.");
  }
  return row;
}

export async function lockShipment(tx: Tx, companyId: string, id: string) {
  const [row] = await tx.select().from(shipment).where(and(eq(shipment.id, id), eq(shipment.companyId, companyId))).for("update");
  if (!row) throw new ApiError(404, "Shipment not found.");
  return row;
}

/* -------------------------------- Booking --------------------------------- */

const nearestHub = (hubs: HubRecord[], place: { city: string; pincode: string }) =>
  hubs.find((h) => h.city.toLowerCase() === place.city.toLowerCase()) ??
  hubs.find((h) => h.pincode && h.pincode.slice(0, 3) === place.pincode.slice(0, 3)) ?? null;

function bookingValues(viewer: Viewer, input: z.output<typeof shipmentInput>, hubs: HubRecord[]): typeof shipment.$inferInsert {
  const q = quote(viewer.company.rateCard, input);
  const { sender, receiver } = input;
  return {
    companyId: viewer.companyId,
    trackingId: `SS${randomRef(10)}`,
    service: input.service,
    status: "Booked",
    senderName: sender.name, senderPhone: sender.phone, senderEmail: sender.email, senderAddress: sender.address,
    senderCity: sender.city, senderState: sender.state, senderPincode: sender.pincode,
    receiverName: receiver.name, receiverPhone: receiver.phone, receiverEmail: receiver.email, receiverAddress: receiver.address,
    receiverCity: receiver.city, receiverState: receiver.state, receiverPincode: receiver.pincode,
    description: input.description,
    actualWeight: input.actualWeight, lengthCm: input.lengthCm, widthCm: input.widthCm, heightCm: input.heightCm,
    numPackages: input.numPackages, volumetricWeight: q.volumetricWeight, chargeableWeight: q.chargeableWeight,
    paymentMode: input.paymentMode,
    codAmountPaise: input.paymentMode === "COD" ? Math.round(input.codAmount * 100) : 0,
    totalPaise: q.totalPaise,
    priceLines: q.lines,
    pickupDate: input.pickupDate, pickupWindow: input.pickupWindow,
    expectedDeliveryDate: expectedDelivery(input.pickupDate, q.days),
    originHubId: nearestHub(hubs, sender)?.id ?? null,
    destinationHubId: nearestHub(hubs, receiver)?.id ?? null,
    createdById: viewer.user.id,
  };
}

/** Books the shipments and opens their history. Returns them in the order given. */
export async function createShipments(tx: Tx, viewer: Viewer, inputs: z.output<typeof shipmentInput>[], hubs: HubRecord[]) {
  if (!inputs.length) return [];
  const values = inputs.map((input) => bookingValues(viewer, input, hubs));
  const inserted = await tx.insert(shipment).values(values).returning();
  const byTrackingId = new Map(inserted.map((r) => [r.trackingId, r]));
  const rows = values.map((v) => byTrackingId.get(v.trackingId)!);
  await firstEvents(tx, rows.map((row) => ({
    target: row,
    input: { type: "booked", status: "Booked", message: "Shipment booked", location: row.senderCity, source: "staff", actorName: viewer.user.name },
  })));
  return rows;
}

export async function bookingEmails(viewer: Viewer, row: ShipmentRecord, origin: string) {
  const recipients = [...new Set([row.senderEmail, row.receiverEmail].filter((e): e is string => !!e))];
  if (!viewer.company.prefs.emailBookingConfirmation || !recipients.length) return { emailed: [], failed: [] };
  const link = { label: "Track this shipment", url: `${appUrl(origin)}/track/${row.trackingId}` };
  const results = await Promise.all(recipients.map(async (to) => ({
    to,
    ok: await trySendMail(template({
      to,
      subject: `Shipment ${row.trackingId} booked`,
      heading: `Booked with ${viewer.company.name}`,
      lines: [
        `Tracking ID: ${row.trackingId}`,
        `From ${row.senderCity} to ${row.receiverCity} · ${row.service}`,
        `Expected delivery: ${formatDate(row.expectedDeliveryDate)}`,
      ],
      link,
    })),
  })));
  return { emailed: results.filter((r) => r.ok).map((r) => r.to), failed: results.filter((r) => !r.ok).map((r) => r.to) };
}

/* ------------------------------ Status changes ---------------------------- */

export async function openException(tx: Tx, row: ShipmentRecord, category: string, severity: Severity, description: string, raisedByName: string) {
  const [open] = await tx.select({ id: exceptionCase.id }).from(exceptionCase)
    .where(and(eq(exceptionCase.shipmentId, row.id), eq(exceptionCase.category, category), ne(exceptionCase.status, "Resolved"))).limit(1);
  if (open) return;
  await tx.insert(exceptionCase).values({
    companyId: row.companyId, shipmentId: row.id, category, severity, description, raisedByName,
    dueAt: new Date(Date.now() + SLA_HOURS[severity] * 3_600_000),
  });
  await notify(tx, row.companyId, severity === "Critical" || severity === "High" ? "error" : "warning",
    `${category}: ${row.trackingId}`, description, row.trackingId);
}

/** The single place where a shipment's status changes. Writes the history entry too. */
export async function applyStatus(tx: Tx, row: ShipmentRecord, to: Status, event: Omit<EventInput, "status" | "type"> & { type?: EventInput["type"] }) {
  const now = event.occurredAt ?? new Date();
  const leavesHub = to === "In Transit" || to === "Out for Delivery" || to === "Delivered" || to === "Picked Up" || to === "Returned";
  const [updated] = await tx.update(shipment).set({
    status: to,
    updatedAt: new Date(),
    deliveredAt: to === "Delivered" ? now : row.deliveredAt,
    ...(leavesHub ? { currentHubId: null } : {}),
  }).where(eq(shipment.id, row.id)).returning();

  await appendEvent(tx, row, { ...event, type: event.type ?? "status", status: to });

  if (to === "Delivered") await notify(tx, row.companyId, "success", `Delivered: ${row.trackingId}`, `${row.receiverName}, ${row.receiverCity}`, row.trackingId);
  if (to === "Cancelled") await notify(tx, row.companyId, "info", `Cancelled: ${row.trackingId}`, event.message, row.trackingId);
  if (to === "Return Initiated") await notify(tx, row.companyId, "warning", `Return started: ${row.trackingId}`, event.message, row.trackingId);
  if (to === "Delivery Failed") await openException(tx, row, "Delivery Failed", "Medium", event.message, event.actorName ?? "System");
  return updated;
}

export function assertTransition(from: string, to: Status) {
  if (!NEXT_STATUSES[from as Status]?.includes(to)) throw new ApiError(409, `A shipment that is “${from}” can't be marked “${to}”.`);
}

/* -------------------------------- After effects --------------------------- */

/** Emails a delivery code to the receiver. Returns false when there is nowhere to send it. */
export async function sendDeliveryCode(row: ShipmentRecord, companyName: string) {
  if (!row.receiverEmail) return false;
  const code = newCode();
  const values = { shipmentId: row.id, codeHash: hashCode(`delivery:${row.id}`, code), expiresAt: new Date(Date.now() + 24 * 3_600_000), attempts: 0, sentAt: new Date() };
  await db.insert(deliveryOtp).values(values).onConflictDoUpdate({ target: deliveryOtp.shipmentId, set: values });
  return trySendMail(template({
    to: row.receiverEmail,
    subject: `Delivery code for ${row.trackingId}`,
    heading: "Your parcel is out for delivery",
    lines: [`${companyName} is delivering ${row.trackingId} today.`, "Share this code with the delivery person only when you receive the parcel."],
    code,
  }));
}

export async function afterStatusChange(row: ShipmentRecord, companyId: string, origin: string) {
  const [org] = await db.select().from(company).where(eq(company.id, companyId));
  const prefs = org?.prefs;
  if (row.status === "Out for Delivery" && (prefs?.requireDeliveryOtp ?? true)) await sendDeliveryCode(row, org.name);
  if (row.receiverEmail && (prefs?.emailStatusUpdates ?? true) && (row.status === "Delivered" || row.status === "Delivery Failed")) {
    await trySendMail(template({
      to: row.receiverEmail,
      subject: `${row.trackingId}: ${row.status}`,
      heading: row.status === "Delivered" ? "Your parcel was delivered" : "We couldn't deliver your parcel",
      lines: [`${org.name} · Tracking ID ${row.trackingId}`],
      link: { label: "View tracking", url: `${appUrl(origin)}/track/${row.trackingId}` },
    }));
  }
}

/** Open parcels and their weight per driver, used for capacity checks. */
export async function driverLoads(companyId: string) {
  const rows = await db.select({
    driverId: shipment.driverId,
    stops: sql<number>`count(*)::int`,
    kg: sql<number>`coalesce(sum(${shipment.chargeableWeight}), 0)::float`,
  }).from(shipment)
    .where(and(eq(shipment.companyId, companyId), sql`${shipment.status} not in ('Delivered','Returned','Cancelled')`, sql`${shipment.driverId} is not null`))
    .groupBy(shipment.driverId);
  return new Map(rows.map((r) => [r.driverId!, { stops: r.stops, kg: Math.round(r.kg * 100) / 100 }]));
}

export async function companyHubs(companyId: string) {
  return db.select().from(hub).where(eq(hub.companyId, companyId)).orderBy(asc(hub.name));
}
