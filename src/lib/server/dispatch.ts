import "server-only";
import { and, eq, inArray, isNull } from "drizzle-orm";
import { shipment } from "@/db/schema";
import { cityCoords, distanceKm } from "@/lib/data";
import { driversWithStats } from "./drivers";
import { selectShipments, type ShipmentRecord } from "./shipments";

/** The place a driver has to go next for this parcel. */
export function nextStop(s: ShipmentRecord) {
  return s.status === "Booked"
    ? { leg: "Pickup" as const, city: s.senderCity, pincode: s.senderPincode, address: s.senderAddress, contact: s.senderName, phone: s.senderPhone }
    : { leg: "Delivery" as const, city: s.receiverCity, pincode: s.receiverPincode, address: s.receiverAddress, contact: s.receiverName, phone: s.receiverPhone };
}

const PRIORITY: Record<string, number> = { Priority: 0, Express: 1, Standard: 2 };
const MAX_KM = 60;

/**
 * Suggests a driver for every unassigned parcel. Rules, not a model: a driver must have
 * room and be near the stop; nearer, same-hub and less busy drivers score higher.
 */
export async function buildPlan(companyId: string) {
  const [drivers, waiting] = await Promise.all([
    driversWithStats(companyId),
    selectShipments().where(and(eq(shipment.companyId, companyId), isNull(shipment.driverId), inArray(shipment.status, ["Booked", "At Hub", "Delivery Failed"]))),
  ]);
  const onDuty = drivers.filter((d) => d.status !== "Off Duty");
  const planned = new Map(onDuty.map((d) => [d.id, { stops: d.load.stops, kg: d.load.kg }]));

  waiting.sort((a, b) => (PRIORITY[a.service] ?? 2) - (PRIORITY[b.service] ?? 2) || a.expectedDeliveryDate.localeCompare(b.expectedDeliveryDate) || a.createdAt.getTime() - b.createdAt.getTime());

  const assignments: { shipmentId: string; trackingId: string; service: string; leg: string; city: string; kg: number; driverId: string; driverName: string; reasons: string[] }[] = [];
  const unplaced: { shipmentId: string; trackingId: string; city: string; reason: string }[] = [];

  for (const s of waiting) {
    const stop = nextStop(s);
    let best: { d: (typeof onDuty)[number]; score: number; reasons: string[] } | null = null;
    let nearby = 0;

    for (const d of onDuty) {
      const base = d.city || d.hubCity;
      let score = 0;
      const reasons: string[] = [];
      if (s.currentHubId && d.hubId === s.currentHubId) { score += 30; reasons.push(`Based at ${d.hubName}`); }
      if (base && base.toLowerCase() === stop.city.toLowerCase()) { score += 50; reasons.push(`Works in ${base}`); }
      else if (d.hubPincode && d.hubPincode.slice(0, 3) === stop.pincode.slice(0, 3)) { score += 45; reasons.push("Same PIN district"); }
      else {
        const from = cityCoords(base), to = cityCoords(stop.city);
        const km = from && to ? distanceKm(from, to) : null;
        if (km !== null && km <= MAX_KM) { score += 35 - km / 4; reasons.push(`${km} km away`); }
        else if (base && !score) continue;
        else if (!base) reasons.push("No base city set");
      }
      nearby++;
      const load = planned.get(d.id)!;
      if (load.stops >= d.maxStops || load.kg + s.chargeableWeight > d.capacityKg) continue;
      score -= load.stops * 2;
      reasons.push(`${d.maxStops - load.stops} stops and ${Math.round((d.capacityKg - load.kg) * 10) / 10} kg free`);
      if (!best || score > best.score) best = { d, score, reasons };
    }

    if (!best) {
      unplaced.push({
        shipmentId: s.id, trackingId: s.trackingId, city: stop.city,
        reason: !onDuty.length ? "No drivers are on duty" : nearby ? "Nearby drivers have no spare capacity" : `No driver works near ${stop.city}`,
      });
      continue;
    }
    const load = planned.get(best.d.id)!;
    load.stops += 1;
    load.kg = Math.round((load.kg + s.chargeableWeight) * 100) / 100;
    assignments.push({
      shipmentId: s.id, trackingId: s.trackingId, service: s.service, leg: stop.leg, city: stop.city, kg: s.chargeableWeight,
      driverId: best.d.id, driverName: best.d.name, reasons: best.reasons,
    });
  }

  return {
    assignments,
    unplaced,
    drivers: onDuty.map((d) => ({
      id: d.id, name: d.name, vehicleType: d.vehicleType, city: d.city || d.hubCity,
      capacityKg: d.capacityKg, maxStops: d.maxStops, current: d.load, planned: planned.get(d.id)!,
    })),
  };
}

/** Orders stops by nearest neighbour, using city positions and then PIN code closeness. */
export function routeOrder<T extends ShipmentRecord>(parcels: T[], startCity?: string | null) {
  const left = [...parcels];
  const out: T[] = [];
  let at = { city: startCity ?? "", pincode: "" };
  while (left.length) {
    const cost = (s: T) => {
      const stop = nextStop(s);
      const from = cityCoords(at.city), to = cityCoords(stop.city);
      const km = from && to ? distanceKm(from, to) : stop.city.toLowerCase() === at.city.toLowerCase() ? 0 : 500;
      const pinGap = at.pincode ? Math.min(Math.abs(Number(stop.pincode) - Number(at.pincode)), 999) / 1000 : 0;
      return km + pinGap;
    };
    let pick = 0;
    for (let i = 1; i < left.length; i++) if (cost(left[i]) < cost(left[pick])) pick = i;
    const [next] = left.splice(pick, 1);
    out.push(next);
    at = nextStop(next);
  }
  return out;
}
