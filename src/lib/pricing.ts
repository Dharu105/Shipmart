import type { RateCard } from "@/db/schema";
import type { Service } from "./data";

export type { RateCard };

/** Starting rates. Each company edits its own in Settings. */
export const DEFAULT_RATE_CARD: RateCard = {
  services: {
    Standard: { base: 60, perKg: 40, days: 5 },
    Express: { base: 100, perKg: 70, days: 3 },
    Priority: { base: 180, perKg: 120, days: 1 },
  },
  fuelPct: 12,
  gstPct: 18,
  handlingPerPackage: 20,
  codFee: 50,
};

export type QuoteInput = {
  service: Service;
  actualWeight: number;
  lengthCm: number;
  widthCm: number;
  heightCm: number;
  numPackages: number;
  paymentMode: "Prepaid" | "COD";
};

export type Quote = {
  volumetricWeight: number;
  chargeableWeight: number;
  lines: { label: string; paise: number }[];
  totalPaise: number;
  days: number;
};

const round = (n: number) => Math.round(n * 100) / 100;

export function quote(card: RateCard, q: QuoteInput): Quote {
  const rate = card.services[q.service];
  const packages = Math.max(1, q.numPackages || 1);
  // Weight and dimensions are entered per package. Volumetric divisor: 5000 cm³/kg.
  const volumetric = round(((q.lengthCm * q.widthCm * q.heightCm) / 5000) * packages) || 0;
  const chargeable = round(Math.max((q.actualWeight || 0) * packages, volumetric));
  // The base rate covers the first 0.5 kg; the rest is billed in 0.5 kg steps.
  const extraKg = Math.ceil(Math.max(0, chargeable - 0.5) * 2) / 2;

  const base = Math.round(rate.base * 100);
  const weight = Math.round(extraKg * rate.perKg * 100);
  const fuel = Math.round(((base + weight) * card.fuelPct) / 100);
  const handling = Math.round((packages - 1) * card.handlingPerPackage * 100);
  const cod = q.paymentMode === "COD" ? Math.round(card.codFee * 100) : 0;
  const subtotal = base + weight + fuel + handling + cod;
  const gst = Math.round((subtotal * card.gstPct) / 100);

  const lines = [
    { label: "Base rate (first 0.5 kg)", paise: base },
    { label: `Extra weight (${extraKg} kg × ₹${rate.perKg})`, paise: weight },
    { label: `Fuel surcharge (${card.fuelPct}%)`, paise: fuel },
    ...(handling ? [{ label: "Handling (extra packages)", paise: handling }] : []),
    ...(cod ? [{ label: "Cash on delivery fee", paise: cod }] : []),
    { label: `GST (${card.gstPct}%)`, paise: gst },
  ];
  return { volumetricWeight: volumetric, chargeableWeight: chargeable, lines, totalPaise: subtotal + gst, days: rate.days };
}

/** Adds transit days to a YYYY-MM-DD date, moving a Sunday arrival to Monday. */
export function expectedDelivery(pickupDate: string, days: number) {
  const d = new Date(`${pickupDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  if (d.getUTCDay() === 0) d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}
