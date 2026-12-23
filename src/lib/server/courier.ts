import "server-only";
import { and, eq, isNotNull } from "drizzle-orm";
import { db } from "@/db";
import { shipment, shipmentEvent } from "@/db/schema";
import { isClosed, type Status } from "@/lib/data";
import { ApiError } from "./api";
import { features } from "./config";
import { appendEvent } from "./events";
import { applyStatus, lockShipment, openException, type ShipmentRecord } from "./shipments";

/* Ship24 tracking API: https://docs.ship24.com */

type Ship24Event = {
  eventId: string;
  status: string | null;
  occurrenceDatetime: string;
  order?: number | null;
  location?: string | null;
  statusMilestone?: string | null;
};
type Ship24Tracking = {
  tracker: { trackerId: string };
  shipment?: { statusMilestone?: string | null };
  events?: Ship24Event[];
};

const base = () => (process.env.SHIP24_BASE_URL || "https://api.ship24.com/public/v1").replace(/\/+$/, "");

async function ship24(path: string, body?: unknown): Promise<Ship24Tracking | undefined> {
  let res: Response;
  try {
    res = await fetch(base() + path, {
      method: body ? "POST" : "GET",
      headers: { Authorization: `Bearer ${process.env.SHIP24_API_KEY}`, "Content-Type": "application/json; charset=utf-8" },
      body: body ? JSON.stringify(body) : undefined,
      // The first lookup for a new number is fetched live from the courier and can be slow.
      signal: AbortSignal.timeout(55_000),
      cache: "no-store",
    });
  } catch {
    throw new ApiError(502, "The courier tracking service didn't respond. Try again shortly.");
  }
  const json = await res.json().catch(() => null);
  if (!res.ok) {
    const reason = json?.errors?.[0]?.message as string | undefined;
    console.error(`Ship24 ${path} returned ${res.status}: ${reason ?? "no message"}`);
    throw new ApiError(502, `Courier tracking failed${reason ? `: ${reason}` : ` (status ${res.status})`}`);
  }
  return json?.data?.trackings?.[0];
}

/** Courier times without a zone are local; assume India. */
export function parseCourierTime(value: string) {
  const hasZone = /(Z|[+-]\d{2}:?\d{2})$/.test(value);
  const iso = value.length === 10 ? `${value}T00:00:00` : value;
  const date = new Date(hasZone ? iso : `${iso}+05:30`);
  return Number.isNaN(date.getTime()) ? new Date() : date;
}

const MILESTONE_STATUS: Record<string, Status> = {
  in_transit: "In Transit",
  out_for_delivery: "Out for Delivery",
  delivered: "Delivered",
  failed_attempt: "Delivery Failed",
  available_for_pickup: "At Hub",
};

/** Pulls the latest courier events into the shipment's history. Returns how many were new. */
export async function syncCourier(row: ShipmentRecord) {
  if (!features().courier) throw new ApiError(503, "Courier tracking isn't set up yet (SHIP24_API_KEY is missing).");
  if (!row.courierTrackingNumber) throw new ApiError(400, "Add the courier's tracking number first.");

  const tracking = row.courierTrackerId
    ? await ship24(`/trackers/${encodeURIComponent(row.courierTrackerId)}/results`)
    : await ship24("/trackers/track", {
        trackingNumber: row.courierTrackingNumber,
        originCountryCode: "IN",
        destinationCountryCode: "IN",
        destinationPostCode: row.receiverPincode,
        shippingDate: row.createdAt.toISOString(),
        shipmentReference: row.trackingId,
      });

  return db.transaction(async (tx) => {
    const current = await lockShipment(tx, row.companyId, row.id);
    // The number may have been changed while we were waiting for the courier.
    if (current.courierTrackingNumber !== row.courierTrackingNumber) return { added: 0, status: current.status };
    await tx.update(shipment).set({ courierTrackerId: tracking?.tracker.trackerId ?? current.courierTrackerId, courierSyncedAt: new Date() })
      .where(eq(shipment.id, row.id));
    if (!tracking) return { added: 0, status: current.status };

    const known = new Set((await tx.select({ id: shipmentEvent.externalId }).from(shipmentEvent)
      .where(and(eq(shipmentEvent.shipmentId, row.id), isNotNull(shipmentEvent.externalId)))).map((e) => e.id));
    // Skip events already stored, and repeats within this response.
    const unique = new Map((tracking.events ?? []).map((e) => [e.eventId, e]));
    const fresh = [...unique.values()]
      .filter((e) => !known.has(`ship24:${e.eventId}`))
      .sort((a, b) => parseCourierTime(a.occurrenceDatetime).getTime() - parseCourierTime(b.occurrenceDatetime).getTime() || (a.order ?? 0) - (b.order ?? 0));

    for (const e of fresh) {
      await appendEvent(tx, current, {
        type: "courier", source: "courier", actorName: current.courierName ?? "Courier",
        message: e.status?.trim() || "Courier update", location: e.location?.trim() || null,
        occurredAt: parseCourierTime(e.occurrenceDatetime), externalId: `ship24:${e.eventId}`,
      });
    }

    // Only new information moves the status, so a manual correction isn't overwritten on every refresh.
    let status = current.status;
    const milestone = tracking.shipment?.statusMilestone ?? "";
    const next = MILESTONE_STATUS[milestone];
    if (fresh.length && next && next !== current.status && !isClosed(current.status) && current.status !== "Return Initiated") {
      const updated = await applyStatus(tx, current, next, {
        source: "courier", actorName: current.courierName ?? "Courier",
        message: `Marked ${next} from the courier's update`,
        occurredAt: parseCourierTime(fresh[fresh.length - 1].occurrenceDatetime),
      });
      status = updated.status;
    } else if (fresh.length && milestone === "exception" && !isClosed(current.status)) {
      await openException(tx, current, "Delay", "High", `${current.courierName ?? "Courier"} reported a problem with this parcel.`, "Courier");
    }
    return { added: fresh.length, status };
  });
}
