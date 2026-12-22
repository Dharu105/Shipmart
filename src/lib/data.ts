export type Shipment = {
  id: string; tracking: string; shipper: string; receiver: string; origin: string; destination: string;
  status: "In Transit" | "Delivered" | "Pending" | "Out for Delivery" | "Failed" | "Processing" | "Returned";
  service: string; weight: string; cost: number; driver: string; eta: string; date: string; progress: number; hub: string; priority: "Standard"|"Express"|"Priority";
  // Extended booking details (optional for legacy/sample rows — filled via detailFor())
  senderName?: string; senderPhone?: string; senderEmail?: string; senderAddress?: string; senderCity?: string; senderPin?: string;
  receiverName?: string; receiverPhone?: string; receiverEmail?: string; receiverAddress?: string; receiverCity?: string; receiverPin?: string;
  description?: string; actualWeight?: number; lengthCm?: number; widthCm?: number; heightCm?: number; numPackages?: number;
  volumetricWeight?: number; chargeableWeight?: number; pickupDate?: string; pickupWindow?: string; bookingDate?: string;
};

/* ---------- Shipment Management helpers ---------- */

export function volumetricWeight(l:number,w:number,h:number){ return (l*w*h)/5000; }
export function chargeableWeight(actualTotal:number, volumetricTotal:number){ return Math.max(actualTotal, volumetricTotal); }

export type PriceBreakdown = { base:number; weightCharge:number; fuel:number; insurance:number; pickupFee:number; handling:number; total:number; ratePerKg:number; etaDays:string };

export function calcPrice(service:string, chargeableKg:number, numPackages:number): PriceBreakdown {
  const express = service==="Express";
  const base = express?42:24;
  const ratePerKg = express?4.8:2.6;
  const weightCharge = Math.round(chargeableKg*ratePerKg*100)/100;
  const subtotal = base+weightCharge;
  const fuel = Math.round(subtotal*0.12*100)/100;
  const insurance = 5;
  const pickupFee = 6;
  const handling = Math.round(numPackages*1.5*100)/100;
  const total = Math.round((subtotal+fuel+insurance+pickupFee+handling)*100)/100;
  return { base, weightCharge, fuel, insurance, pickupFee, handling, total, ratePerKg, etaDays: express?"1–2 business days":"3–5 business days" };
}

export function generateTrackingId(){ return "SS360-"+Math.floor(100000+Math.random()*900000); }

/** Return actual shipment detail fields without fabricating placeholder contact info. */
export function detailFor(s:Shipment){
  const w = parseFloat(s.weight)||0;
  const L = s.lengthCm ?? 0;
  const W = s.widthCm ?? 0;
  const H = s.heightCm ?? 0;
  const n = s.numPackages ?? 1;
  const vol = s.volumetricWeight ?? (L && W && H ? Math.round(volumetricWeight(L,W,H)*n*10)/10 : 0);
  const actual = s.actualWeight ?? w;
  const chargeable = s.chargeableWeight ?? Math.round(chargeableWeight(actual*n, vol)*10)/10;
  const price = calcPrice(s.service==="Express"?"Express":"Standard", chargeable, n);
  return {
    senderName: s.senderName ?? s.shipper,
    senderPhone: s.senderPhone ?? "—",
    senderEmail: s.senderEmail ?? "—",
    senderAddress: s.senderAddress ?? "—",
    senderCity: s.senderCity ?? s.origin,
    senderPin: s.senderPin ?? "—",
    receiverName: s.receiverName ?? s.receiver,
    receiverPhone: s.receiverPhone ?? "—",
    receiverEmail: s.receiverEmail ?? "—",
    receiverAddress: s.receiverAddress ?? "—",
    receiverCity: s.receiverCity ?? s.destination,
    receiverPin: s.receiverPin ?? "—",
    description: s.description ?? "—",
    actualWeight: actual, lengthCm: L, widthCm: W, heightCm: H, numPackages: n,
    volumetricWeight: vol, chargeableWeight: chargeable,
    pickupDate: s.pickupDate ?? s.date, pickupWindow: s.pickupWindow ?? "—",
    bookingDate: s.bookingDate ?? s.date, price,
  };
}

export const JOURNEY_STAGES = [
  "Booking Confirmed","Picked Up","Reached Origin Hub","Dispatched","Reached Destination Hub","Out for Delivery","Delivered",
] as const;

/** Map a shipment's progress/status to a journey stage index (0-6). */
export function journeyStageIndex(s:Shipment): number {
  if(s.status==="Delivered"||s.status==="Returned") return 6;
  if(s.status==="Out for Delivery") return 5;
  if(s.status==="Pending") return 0;
  if(s.status==="Processing") return 1;
  // In Transit / Failed
  const p = s.progress;
  if(p<15) return 1;
  if(p<30) return 2;
  if(p<55) return 3;
  if(p<85) return 4;
  return 5;
}

export type JourneyEvent = { stage:string; location:string; time:string; desc:string; state:"done"|"current"|"upcoming" };

/** Generate a simulated journey timeline for a shipment. */
export function journeyFor(s:Shipment): JourneyEvent[] {
  const d = detailFor(s);
  const cur = journeyStageIndex(s);
  const originHub = s.hub || s.origin.split(",")[0]+" Hub";
  const destHub = s.destination.split(",")[0]+" Hub";
  const locs = [d.senderCity, d.senderCity, originHub, originHub, destHub, d.receiverCity, d.receiverCity];
  const descs = [
    "Booking confirmed & shipping label generated",
    "Package picked up from sender by courier",
    "Package received & scanned at origin hub",
    "Dispatched from origin hub on linehaul",
    "Package arrived at destination hub",
    "Out for delivery — courier en route to receiver",
    "Delivered & proof of delivery captured",
  ];
  const times = ["Day 1 · 8:12 AM","Day 1 · 10:05 AM","Day 1 · 2:40 PM","Day 2 · 7:15 AM","Day 3 · 9:30 AM","Day 3 · 1:20 PM","Day 3 · 4:45 PM"];
  return JOURNEY_STAGES.map((stage,i)=>({
    stage, location: locs[i], time: times[i], desc: descs[i],
    state: i<cur ? "done" : i===cur ? (s.status==="Delivered"?"done":"current") : "upcoming",
  }));
}

export const cityPos:Record<string,{x:number;y:number}> = {
  "Chicago, IL":{x:62,y:22},"Dallas, TX":{x:48,y:68},"Los Angeles, CA":{x:10,y:58},"Phoenix, AZ":{x:24,y:66},
  "New York, NY":{x:88,y:20},"Boston, MA":{x:94,y:16},"Atlanta, GA":{x:72,y:62},"Charlotte, NC":{x:78,y:56},
  "Detroit, MI":{x:74,y:24},"Indianapolis, IN":{x:70,y:34},"Houston, TX":{x:52,y:80},"Austin, TX":{x:50,y:74},
  "Philadelphia, PA":{x:84,y:28},"Pittsburgh, PA":{x:78,y:30},"Denver, CO":{x:36,y:44},"Colorado Springs, CO":{x:36,y:52},
  "Milwaukee, WI":{x:64,y:20},"Portland, OR":{x:8,y:22},"Seattle, WA":{x:8,y:12},"Nashville, TN":{x:66,y:58},
  "Memphis, TN":{x:60,y:62},"Miami, FL":{x:82,y:88},"Orlando, FL":{x:80,y:80},"Cleveland, OH":{x:76,y:26},
  "Las Vegas, NV":{x:18,y:50},"Salt Lake City, UT":{x:26,y:40},"Kansas City, MO":{x:52,y:40},"St. Louis, MO":{x:58,y:42},
  "San Jose, CA":{x:8,y:52},"Sacramento, CA":{x:9,y:44},
};

export type Driver = {
  id: number; name: string; vehicle: string; plate: string; status: string;
  rating: number; deliveries: number; hub: string; avatar: string; color: string;
  trips: number; onTime: number; earnings: string;
};

export type Hub = {
  name: string; code: string; city: string; capacity: number;
  inbound: number; outbound: number; staff: number; status: string; delay: string;
};

export type TrendPoint = { day: string; shipments: number; delivered: number; failed: number };
export type StatusDistItem = { label: string; value: number; color: string };
export type ActivityItem = { icon: string; color: string; text: string; time: string; user: string };
export type NotificationItem = { id: number; title: string; body: string; time: string; type: string; read: boolean };
export type ExceptionItem = {
  id: number; tracking: string; type: string; severity: string;
  location: string; desc: string; status: string; date: string; action: string;
};

export const initialShipments: Shipment[] = [];

export const drivers: Driver[] = [];

export const hubs: Hub[] = [];

export const weeklyTrend: TrendPoint[] = [];

export const statusDist: StatusDistItem[] = [];

export const activities: ActivityItem[] = [];

export const notificationsList: NotificationItem[] = [];

export const exceptionsList: ExceptionItem[] = [];

export const cities = ["Chicago, IL","Los Angeles, CA","New York, NY","Atlanta, GA","Houston, TX","Dallas, TX","Denver, CO","Miami, FL","Seattle, WA","Boston, MA","Phoenix, AZ","Portland, OR"];
export const companies: string[] = [];

export function statusColor(s:string){
  if(s==="Delivered") return "#256B45";
  if(s==="In Transit") return "#641E2B";
  if(s==="Out for Delivery") return "#7B2838";
  if(s==="Pending") return "#9E5E16";
  if(s==="Failed") return "#A4232E";
  if(s==="Processing") return "#49131F";
  if(s==="Returned") return "#9C4A28";
  return "#81736D";
}
export function statusBg(s:string){
  if(s==="Delivered") return "#E7F3EC";
  if(s==="In Transit") return "#F4E7E9";
  if(s==="Out for Delivery") return "#F6E9EC";
  if(s==="Pending") return "#FBF0DD";
  if(s==="Failed") return "#FBE8EA";
  if(s==="Processing") return "#EFE4E6";
  if(s==="Returned") return "#FAECE4";
  return "#F3ECE0";
}
