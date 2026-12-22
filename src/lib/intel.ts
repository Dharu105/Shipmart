import type { Shipment } from "./data";
import { detailFor } from "./data";

/* ------------------------------------------------------------------ *
 * Deterministic pseudo-random helpers (so demo scores stay stable)
 * ------------------------------------------------------------------ */
function hashStr(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return Math.abs(h);
}
function seeded(seed: number, min: number, max: number) {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  const f = x - Math.floor(x);
  return Math.round((min + f * (max - min)) * 10) / 10;
}
const clamp = (n: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, n));

/* ================================================================== *
 * SMART DISPATCH AUTOPILOT
 * ================================================================== */

export type DriverStatus = "Available" | "On Route" | "Loading" | "Off Shift";
export type FleetDriver = {
  id: number; name: string; avatar: string; color: string; phone: string;
  vehicle: string; plate: string; capacityKg: number; usedKg: number;
  zone: DeliveryZone; distanceKm: number; status: DriverStatus;
  rating: number; onTime: number; activeStops: number; maxStops: number;
  shiftEndsInMin: number; hub: string;
};

export const ZONES = ["North Metro", "Central", "West Corridor", "East Metro", "South Belt"] as const;
export type DeliveryZone = typeof ZONES[number];

export const fleet: FleetDriver[] = [
  { id:1, name:"Marcus Webb", avatar:"MW", color:"#641E2B", phone:"+1 (312) 555-0142", vehicle:"Ford Transit Van", plate:"IL-4829-X", capacityKg:1200, usedKg:420, zone:"North Metro", distanceKm:3.2, status:"Available", rating:4.9, onTime:98, activeStops:2, maxStops:12, shiftEndsInMin:305, hub:"Chicago Hub" },
  { id:2, name:"Elena Rodriguez", avatar:"ER", color:"#256B45", phone:"+1 (213) 555-0177", vehicle:"Mercedes Sprinter", plate:"CA-7712-K", capacityKg:1500, usedKg:1350, zone:"West Corridor", distanceKm:8.6, status:"Loading", rating:5.0, onTime:99, activeStops:7, maxStops:12, shiftEndsInMin:210, hub:"LA Hub" },
  { id:3, name:"James Okafor", avatar:"JO", color:"#49131F", phone:"+1 (404) 555-0119", vehicle:"Ram ProMaster", plate:"GA-3391-M", capacityKg:1100, usedKg:180, zone:"Central", distanceKm:5.1, status:"Available", rating:4.8, onTime:96, activeStops:1, maxStops:10, shiftEndsInMin:390, hub:"Atlanta Hub" },
  { id:4, name:"Sarah Chen", avatar:"SC", color:"#9E4D57", phone:"+1 (313) 555-0164", vehicle:"Ford Transit Van", plate:"MI-5510-P", capacityKg:1000, usedKg:760, zone:"East Metro", distanceKm:11.4, status:"On Route", rating:4.9, onTime:97, activeStops:8, maxStops:12, shiftEndsInMin:150, hub:"Detroit Hub" },
  { id:5, name:"David Park", avatar:"DP", color:"#7C3847", phone:"+1 (917) 555-0138", vehicle:"Nissan NV200", plate:"NY-8823-R", capacityKg:750, usedKg:120, zone:"East Metro", distanceKm:6.8, status:"Available", rating:4.7, onTime:95, activeStops:0, maxStops:10, shiftEndsInMin:330, hub:"NYC Hub" },
  { id:6, name:"Priya Nair", avatar:"PN", color:"#8C4A58", phone:"+1 (215) 555-0198", vehicle:"Mercedes Sprinter", plate:"PA-6645-T", capacityKg:1500, usedKg:900, zone:"Central", distanceKm:9.3, status:"Available", rating:4.9, onTime:98, activeStops:3, maxStops:12, shiftEndsInMin:265, hub:"Philadelphia Hub" },
  { id:7, name:"Tom Becker", avatar:"TB", color:"#6E564E", phone:"+1 (303) 555-0121", vehicle:"Chevrolet Express", plate:"CO-2298-W", capacityKg:900, usedKg:870, zone:"West Corridor", distanceKm:14.2, status:"Loading", rating:4.6, onTime:93, activeStops:6, maxStops:10, shiftEndsInMin:120, hub:"Denver Hub" },
  { id:8, name:"Aisha Bello", avatar:"AB", color:"#3E6E52", phone:"+1 (713) 555-0185", vehicle:"Ford Transit Van", plate:"TX-9904-H", capacityKg:1200, usedKg:260, zone:"South Belt", distanceKm:2.4, status:"Available", rating:4.8, onTime:97, activeStops:1, maxStops:12, shiftEndsInMin:410, hub:"Houston Hub" },
];

export type ScoreFactor = { label: string; weight: number; score: number; earned: number; note: string };
export type DriverRec = { driver: FleetDriver; total: number; factors: ScoreFactor[]; eligible: boolean; reason: string };

function zoneOf(s: Shipment): DeliveryZone {
  const h = hashStr(s.destination);
  return ZONES[h % ZONES.length];
}

export function recommendDrivers(shipment: Shipment, count = 3): DriverRec[] {
  const zone = zoneOf(shipment);
  const parcelKg = parseFloat(shipment.weight) || 15;
  const deadlineMin = shipment.service === "Express" ? 150 : 300;
  const seedBase = hashStr(shipment.tracking);

  const recs = fleet.map((d, i) => {
    const availScore = d.status === "Available" ? 100 : d.status === "Loading" ? 58 : d.status === "On Route" ? 22 : 0;
    const remaining = Math.max(0, d.capacityKg - d.usedKg);
    const capacityScore = clamp((remaining / d.capacityKg) * 100);
    const workloadScore = clamp(100 - (d.activeStops / d.maxStops) * 100);
    const distanceScore = clamp(100 - d.distanceKm * 4.2);
    const deadlineScore = clamp(d.shiftEndsInMin >= deadlineMin ? 100 : (d.shiftEndsInMin / deadlineMin) * 100);
    const zoneScore = d.zone === zone ? 100 : ZONES.indexOf(d.zone) === (ZONES.indexOf(zone) + 2) % ZONES.length ? 55 : 30;

    const factors: ScoreFactor[] = [
      { label:"Distance to delivery", weight:20, score:Math.round(distanceScore), earned:Math.round(distanceScore*0.2), note:`${d.distanceKm} km from pickup` },
      { label:"Driver availability", weight:20, score:availScore, earned:Math.round(availScore*0.2), note:d.status },
      { label:"Current workload", weight:15, score:Math.round(workloadScore), earned:Math.round(workloadScore*0.15), note:`${d.activeStops}/${d.maxStops} stops today` },
      { label:"Vehicle capacity", weight:15, score:Math.round(capacityScore), earned:Math.round(capacityScore*0.15), note:`${remaining} kg free of ${d.capacityKg} kg` },
      { label:"Delivery deadline fit", weight:15, score:Math.round(deadlineScore), earned:Math.round(deadlineScore*0.15), note:`${Math.floor(d.shiftEndsInMin/60)}h ${d.shiftEndsInMin%60}m shift left` },
      { label:"Zone compatibility", weight:15, score:zoneScore, earned:Math.round(zoneScore*0.15), note:d.zone === zone ? `Serves ${zone}` : `${d.zone} → ${zone}` },
    ];
    const total = factors.reduce((a, f) => a + f.earned, 0);
    const eligible = d.status !== "Off Shift" && remaining >= parcelKg;
    const top = [...factors].sort((a, b) => b.score - a.score)[0];
    const weak = [...factors].sort((a, b) => a.score - b.score)[0];
    const reason = `${d.name} is ${total >= 80 ? "an excellent" : total >= 65 ? "a strong" : "a workable"} match — strongest on ${top.label.toLowerCase()} (${top.note}), constrained by ${weak.label.toLowerCase()} (${weak.note}).`;
    return { driver: d, total: Math.min(100, Math.round(total + (eligible ? 0 : -12) + (seeded(seedBase + i, -2, 2)))), factors, eligible, reason };
  });

  return recs.sort((a, b) => b.total - a.total).slice(0, count);
}

export const assignedDeliveries = [
  { driver:"Sarah Chen", tracking:"SS360-88408", stops:9, completed:5, zone:"East Metro" as DeliveryZone, progress:56, eta:"4:10 PM", vehicle:"MI-5510-P" },
  { driver:"Elena Rodriguez", tracking:"SS360-88419", stops:11, completed:7, zone:"West Corridor" as DeliveryZone, progress:73, eta:"2:15 PM", vehicle:"CA-7712-K" },
  { driver:"Priya Nair", tracking:"SS360-88379", stops:8, completed:6, zone:"Central" as DeliveryZone, progress:81, eta:"6:00 PM", vehicle:"PA-6645-T" },
  { driver:"Marcus Webb", tracking:"SS360-88421", stops:6, completed:4, zone:"North Metro" as DeliveryZone, progress:68, eta:"4:30 PM", vehicle:"IL-4829-X" },
];

/* ================================================================== *
 * DELIVERY INTELLIGENCE ENGINE — readiness scoring (rule based)
 * ================================================================== */

export type RiskLevel = "Low Risk" | "Medium Risk" | "High Risk";
export type ReadinessFactor = { key:string; label:string; weight:number; score:number; earned:number; note:string; ok:boolean };
export type ReadinessResult = {
  score:number; level:RiskLevel; color:string; factors:ReadinessFactor[];
  actions:string[]; summary:string;
};

export function readinessFor(s: Shipment): ReadinessResult {
  const d = detailFor(s);
  const seed = hashStr(s.tracking);

  const addrParts = [d.senderAddress, d.senderCity, d.senderPin, d.receiverAddress, d.receiverCity, d.receiverPin].filter(Boolean).length;
  const addressScore = clamp((addrParts / 6) * 100 - (d.receiverPin && d.receiverPin.length === 5 ? 0 : 22));
  const geocodeScore = clamp(seeded(seed + 1, 62, 99));
  const recipientScore = s.status === "Failed" ? 25 : clamp(seeded(seed + 2, 58, 99));
  const failedAttempts = s.status === "Failed" ? 2 : seeded(seed + 3, 0, 2) > 1.5 ? 1 : 0;
  const attemptScore = clamp(100 - failedAttempts * 40);
  const historyScore = clamp(seeded(seed + 4, 70, 99));
  const routeScore = s.status === "Failed" ? 40 : clamp(seeded(seed + 5, 55, 98));
  const timeScore = s.service === "Express" ? clamp(seeded(seed + 6, 60, 96)) : clamp(seeded(seed + 7, 70, 99));

  const raw: {key:string;label:string;weight:number;score:number;note:string;action:string;ok:boolean}[] = [
    { key:"address", label:"Address completeness", weight:20, score:Math.round(addressScore), note:addressScore>=90?"Full address, city and 5-digit PIN present":addressScore>=70?"Address present, PIN needs verification":"Missing address components or invalid PIN", action:"Verify the delivery address and 5-digit PIN with the receiver before dispatch.", ok: addressScore>=90 },
    { key:"geocode", label:"Geocoding confidence", weight:15, score:Math.round(geocodeScore), note:`Map match confidence ${Math.round(geocodeScore)}% · ${geocodeScore>=85?"rooftop-level":"street-level"} match`, action:"Manually drop the pin on the map to raise geocoding confidence.", ok: geocodeScore>=85 },
    { key:"recipient", label:"Recipient availability", weight:15, score:Math.round(recipientScore), note:recipientScore>=80?"Receiver confirmed availability window":recipientScore>=60?"No confirmation received yet":"Receiver marked unavailable on previous contact", action:"Confirm recipient availability and preferred delivery window before dispatch.", ok: recipientScore>=80 },
    { key:"attempts", label:"Previous failed attempts", weight:15, score:Math.round(attemptScore), note:failedAttempts===0?"No failed delivery attempts recorded":`${failedAttempts} failed attempt${failedAttempts>1?"s":""} on record`, action:"Call the receiver to reconfirm access instructions before the next attempt.", ok: failedAttempts===0 },
    { key:"history", label:"Historical delivery success", weight:15, score:Math.round(historyScore), note:`${Math.round(historyScore)}% success rate at this destination PIN`, action:"Offer a safe-drop or alternate pickup point for this destination.", ok: historyScore>=85 },
    { key:"route", label:"Route feasibility", weight:10, score:Math.round(routeScore), note:routeScore>=80?"Lane open · no disruptions forecast":routeScore>=60?"Minor congestion risk on the linehaul corridor":"Route disruption likely — capacity or weather risk", action:"Select an alternate lane or add buffer time to the ETA.", ok: routeScore>=80 },
    { key:"time", label:"Delivery time constraints", weight:10, score:Math.round(timeScore), note:timeScore>=80?"Deliverable inside current service window":"Delivery window is tight for the selected service level", action:"Upgrade to Express or reschedule the delivery window.", ok: timeScore>=80 },
  ];

  const factors: ReadinessFactor[] = raw.map(f => ({ key:f.key, label:f.label, weight:f.weight, score:f.score, earned:Math.round(f.score*f.weight/100), note:f.note, ok:f.ok }));
  const score = Math.round(factors.reduce((a, f) => a + f.earned, 0));
  const level: RiskLevel = score >= 80 ? "Low Risk" : score >= 60 ? "Medium Risk" : "High Risk";
  const color = level === "Low Risk" ? "#256B45" : level === "Medium Risk" ? "#A46214" : "#A4232E";
  const actions = raw.filter(f => !f.ok).sort((a, b) => b.weight - a.weight).map(f => f.action);
  const summary = actions.length === 0
    ? "All readiness checks passed. Shipment is cleared for first-attempt dispatch."
    : `${level}: ${actions[0]}`;
  return { score, level, color, factors, actions: actions.length ? actions : ["No action required — shipment is dispatch-ready."], summary };
}

/* ================================================================== *
 * TRUSTPROOF — digital shipment passport
 * ================================================================== */

export type TrustEvent = {
  stage: string; date: string; time: string; location: string; operator: string;
  detail: string; hash: string; verified: boolean;
};
export type Pod = {
  recipient: string; relationship: string; timestamp: string; signature: string;
  photoCaptured: boolean; gps: string; verification: "Verified" | "Partial" | "Pending"; otp: string; device: string;
};

function shortHash(seed: number) {
  const chars = "0123456789abcdef";
  let h = "";
  const n = hashStr(String(seed));
  for (let i = 0; i < 12; i++) h += chars[(n >> (i % 24)) & 15];
  return `0x${h}`;
}

export function passportIdFor(s: Shipment) {
  return "TP-" + s.tracking.replace(/\D/g, "").slice(0, 8) + "-" + (hashStr(s.tracking) % 97 + 10);
}

export function trustTrail(s: Shipment) {
  const d = detailFor(s);
  const cur = s.status === "Delivered" || s.status === "Returned" ? 7 : s.status === "Out for Delivery" ? 6 : s.status === "Pending" ? 1 : s.status === "Processing" ? 2 : s.progress > 70 ? 5 : s.progress > 40 ? 4 : 3;
  const origin = s.hub || s.origin.split(",")[0] + " Hub";
  const dest = s.destination.split(",")[0] + " Hub";
  const rows = [
    { stage:"Booking confirmed", location:d.senderCity, operator:"Web booking (simulated)", detail:`${s.senderName} created shipment · ${s.service} service` },
    { stage:"Pickup scan", location:d.senderAddress + ", " + d.senderCity, operator:"Marcus Webb · Driver", detail:`${d.numPackages} parcel(s) scanned · actual ${d.actualWeight} kg` },
    { stage:"Hub arrival", location:origin, operator:"Hub Ops · Inbound dock 3", detail:"Inbound scan completed · sortation assigned" },
    { stage:"Hub departure", location:origin, operator:"Linehaul LH-2214", detail:`Loaded to trailer TRL-8891 · manifest sealed` },
    { stage:"Dispatch assignment", location:dest, operator:"Ava Reynolds · Dispatch", detail:`Assigned to ${s.driver === "— Unassigned" ? "Marcus Webb" : s.driver} · route optimized` },
    { stage:"Out for delivery", location:d.receiverCity, operator:`${s.driver === "— Unassigned" ? "Marcus Webb" : s.driver} · Driver`, detail:"On vehicle · receiver notified via SMS" },
    { stage:"Delivery completion", location:d.receiverAddress + ", " + d.receiverCity, operator:"Receiver · signature capture", detail:"Proof of delivery captured · GPS verified" },
  ];
  const events: TrustEvent[] = rows.map((r, i) => ({
    ...r,
    date: i < 2 ? "12 May 2026" : i < 5 ? "13 May 2026" : "14 May 2026",
    time: ["08:12 AM","10:05 AM","02:40 PM","07:15 AM","09:30 AM","01:20 PM","04:45 PM"][i],
    hash: shortHash(hashStr(s.tracking) + i),
    verified: i < cur,
  }));
  const delivered = s.status === "Delivered" || s.status === "Returned";
  const pod: Pod = {
    recipient: d.receiverName,
    relationship: "Authorised receiver",
    timestamp: delivered ? "14 May 2026 · 04:45 PM" : "Pending delivery",
    signature: d.receiverName,
    photoCaptured: delivered,
    gps: `${(32 + (hashStr(s.tracking) % 900) / 100).toFixed(5)}° N, ${(96 + (hashStr(s.destination) % 900) / 100).toFixed(5)}° W`,
    verification: delivered ? "Verified" : s.status === "Out for Delivery" ? "Partial" : "Pending",
    otp: String(100000 + (hashStr(s.tracking) % 899999)),
    device: "Driver app v4.2.1 · GPS accuracy ±4 m",
  };
  const verifiedCount = events.filter(e => e.verified).length;
  return { events, pod, passportId: passportIdFor(s), integrity: Math.round((verifiedCount / events.length) * 100), delivered };
}

/* ================================================================== *
 * HUB OPERATIONS
 * ================================================================== */

export type HubAlert = { id:number; parcel:string; expected:string; scannedAt:string; severity:"High"|"Medium"|"Low"; status:"Open"|"Resolved"; note:string };
export const hubAlertsSeed: HubAlert[] = [
  { id:1, parcel:"SS360-88408", expected:"Detroit Hub", scannedAt:"Indianapolis Hub · 11:42 AM", severity:"High", status:"Open", note:"Parcel scanned 260 km from its routing hub — held for corrective linehaul." },
  { id:2, parcel:"SS360-88360", expected:"Portland Hub", scannedAt:"Seattle Hub · 10:18 AM", severity:"Medium", status:"Open", note:"Diverted during sortation; re-route tag applied." },
  { id:3, parcel:"SS360-88372", expected:"Denver Hub", scannedAt:"Colorado Springs Hub · 09:05 AM", severity:"Medium", status:"Open", note:"Destination hub mismatch — awaiting dispatch decision." },
  { id:4, parcel:"SS360-88335", expected:"Las Vegas Hub", scannedAt:"Salt Lake City Hub · 08:30 AM", severity:"Low", status:"Resolved", note:"Re-routed successfully, delivered to correct linehaul." },
  { id:5, parcel:"SS360-88391", expected:"San Jose Hub", scannedAt:"Sacramento Hub · 07:55 AM", severity:"Low", status:"Resolved", note:"Scanner misconfiguration — parcel physically at correct hub." },
];

export type Bag = { id:string; destination:string; hub:string; parcels:number; weightKg:number; status:"Open"|"Sealed"|"In Transit"; seal:string };
export const bagsSeed: Bag[] = [
  { id:"BAG-CHI-4471", destination:"Dallas, TX", hub:"Chicago Hub", parcels:24, weightKg:186.4, status:"Sealed", seal:"SL-992140" },
  { id:"BAG-LAX-2210", destination:"Phoenix, AZ", hub:"LA Hub", parcels:18, weightKg:142.8, status:"In Transit", seal:"SL-992201" },
  { id:"BAG-NYC-8830", destination:"Boston, MA", hub:"NYC Hub", parcels:31, weightKg:204.2, status:"Open", seal:"—" },
  { id:"BAG-ATL-5521", destination:"Charlotte, NC", hub:"Atlanta Hub", parcels:12, weightKg:98.1, status:"Sealed", seal:"SL-992388" },
  { id:"BAG-DEN-1190", destination:"Colorado Springs, CO", hub:"Denver Hub", parcels:9, weightKg:76.5, status:"Open", seal:"—" },
];

export type Manifest = { id:string; origin:string; destination:string; parcels:number; weightKg:number; vehicle:string; status:"Draft"|"Locked"|"Departed"; createdAt:string; seal:string };
export const manifestsSeed: Manifest[] = [
  { id:"MAN-2026-0512-01", origin:"Chicago Hub", destination:"Dallas Hub", parcels:248, weightKg:1840, vehicle:"Truck IL-8842 · 53ft", status:"Departed", createdAt:"Today · 06:40 AM", seal:"MS-447120" },
  { id:"MAN-2026-0512-02", origin:"LA Hub", destination:"Phoenix Hub", parcels:186, weightKg:1298, vehicle:"Truck CA-2210 · 48ft", status:"Locked", createdAt:"Today · 09:15 AM", seal:"MS-447121" },
  { id:"MAN-2026-0512-03", origin:"NYC Hub", destination:"Boston Hub", parcels:142, weightKg:964, vehicle:"Truck NY-3391 · 40ft", status:"Draft", createdAt:"Today · 11:02 AM", seal:"—" },
  { id:"MAN-2026-0512-04", origin:"Atlanta Hub", destination:"Charlotte Hub", parcels:96, weightKg:712, vehicle:"Truck GA-5510 · 40ft", status:"Locked", createdAt:"Today · 10:20 AM", seal:"MS-447122" },
];

export const inboundParcels = [
  { tracking:"SS360-88421", origin:"Chicago, IL", dock:"Dock 3", scans:4, weight:"42 kg", sla:"On time", status:"Sorted" },
  { tracking:"SS360-88419", origin:"Los Angeles, CA", dock:"Dock 1", scans:3, weight:"18 kg", sla:"On time", status:"Sorted" },
  { tracking:"SS360-88408", origin:"Detroit, MI", dock:"Dock 4", scans:2, weight:"120 kg", sla:"At risk", status:"Processing" },
  { tracking:"SS360-88379", origin:"Philadelphia, PA", dock:"Dock 2", scans:5, weight:"12 kg", sla:"On time", status:"Sorted" },
  { tracking:"SS360-88372", origin:"Denver, CO", dock:"Dock 3", scans:1, weight:"210 kg", sla:"Delayed", status:"Hold" },
  { tracking:"SS360-88366", origin:"Chicago, IL", dock:"Dock 1", scans:3, weight:"22 kg", sla:"On time", status:"Sorted" },
];

export const outboundParcels = [
  { tracking:"SS360-88415", dest:"Charlotte, NC", route:"LH-2214", bags:3, cutoff:"2:30 PM", status:"Loading" },
  { tracking:"SS360-88397", dest:"Boston, MA", route:"LH-1108", bags:2, cutoff:"3:00 PM", status:"Ready" },
  { tracking:"SS360-88348", dest:"Orlando, FL", route:"LH-3320", bags:1, cutoff:"1:45 PM", status:"Departed" },
  { tracking:"SS360-88335", dest:"Salt Lake City, UT", route:"LH-4417", bags:2, cutoff:"4:15 PM", status:"Ready" },
  { tracking:"SS360-88329", dest:"St. Louis, MO", route:"LH-5502", bags:1, cutoff:"2:00 PM", status:"Loading" },
];

/* ================================================================== *
 * EXCEPTIONS & RETURNS
 * ================================================================== */

export type ExceptionCategory = "Failed Delivery" | "Delayed Shipment" | "Incorrect Address" | "Recipient Unavailable" | "Damaged Shipment" | "Return to Origin";

export type ExceptionRecord = {
  id:number; tracking:string; category:ExceptionCategory; severity:"High"|"Medium"|"Low";
  customer:string; destination:string; desc:string; raisedAt:string;
  status:"Open"|"In Review"|"Resolved"; sla:string; resolution:string;
};

export const exceptionRecords: ExceptionRecord[] = [
  { id:1, tracking:"SS360-88385", category:"Failed Delivery", severity:"High", customer:"Living Spaces", destination:"Austin, TX", desc:"Recipient unavailable — gate locked, no answer after 3 attempts.", raisedAt:"Today · 09:42 AM", status:"Open", sla:"Breach in 4h", resolution:"Reschedule for tomorrow's first wave" },
  { id:2, tracking:"SS360-88354", category:"Damaged Shipment", severity:"High", customer:"Office Depot", destination:"Memphis, TN", desc:"Outer packaging torn; contents inspected and refused at dock.", raisedAt:"Yesterday · 04:10 PM", status:"In Review", sla:"Breach in 11h", resolution:"Process damage claim and return to sender" },
  { id:3, tracking:"SS360-88421", category:"Delayed Shipment", severity:"Medium", customer:"Atlas Retail Group", destination:"Dallas, TX", desc:"Traffic congestion on I-55 corridor — ETA revised +25 min.", raisedAt:"Today · 11:15 AM", status:"Open", sla:"Breach in 8h", resolution:"Notify receiver of revised window" },
  { id:4, tracking:"SS360-88391", category:"Incorrect Address", severity:"Medium", customer:"DataCenter One", destination:"Sacramento, CA", desc:"Suite number missing; geocode fell back to street centroid.", raisedAt:"Today · 08:03 AM", status:"Open", sla:"Breach in 12h", resolution:"Verify address with shipper" },
  { id:5, tracking:"SS360-88329", category:"Recipient Unavailable", severity:"High", customer:"Animal House", destination:"St. Louis, MO", desc:"Receiver refused delivery — wrong order received from shipper.", raisedAt:"2 days ago", status:"In Review", sla:"Breach in 6h", resolution:"Return to origin and raise shipper correction" },
  { id:6, tracking:"SS360-88341", category:"Return to Origin", severity:"Medium", customer:"Industrial Supply", destination:"Cleveland, OH", desc:"Three unsuccessful attempts; shipment flagged for RTO.", raisedAt:"2 days ago", status:"Open", sla:"Breach in 20h", resolution:"Generate RTO manifest and credit note" },
  { id:7, tracking:"SS360-88360", category:"Delayed Shipment", severity:"Low", customer:"WholeFoods Market", destination:"Seattle, WA", desc:"Held at origin hub for consolidated linehaul.", raisedAt:"Yesterday · 02:25 PM", status:"Resolved", sla:"Met", resolution:"Released on LH-1108 · delivered on time" },
  { id:8, tracking:"SS360-88372", category:"Incorrect Address", severity:"Low", customer:"ConstructPro", destination:"Colorado Springs, CO", desc:"Street suffix mismatch auto-corrected by address validation.", raisedAt:"Yesterday · 10:12 AM", status:"Resolved", sla:"Met", resolution:"Address normalised and re-dispatched" },
  { id:9, tracking:"SS360-88348", category:"Failed Delivery", severity:"Medium", customer:"Kids Kingdom", destination:"Orlando, FL", desc:"Business closed outside posted receiving hours.", raisedAt:"Yesterday · 05:35 PM", status:"Resolved", sla:"Met", resolution:"Delivered next morning attempt" },
  { id:10, tracking:"SS360-88366", category:"Damaged Shipment", severity:"Low", customer:"MobileHub Stores", destination:"Milwaukee, WI", desc:"Minor corner dent on outer carton; contents intact.", raisedAt:"2 days ago", status:"Resolved", sla:"Met", resolution:"Delivered with exception note" },
];

/* ================================================================== *
 * REPORTS & ANALYTICS
 * ================================================================== */

export const trendSeries = [
  { label:"Week 1", shipments:9840, delivered:9180, failed:284, firstAttempt:86.2 },
  { label:"Week 2", shipments:10620, delivered:9960, failed:296, firstAttempt:87.4 },
  { label:"Week 3", shipments:11280, delivered:10640, failed:310, firstAttempt:88.1 },
  { label:"Week 4", shipments:12040, delivered:11420, failed:302, firstAttempt:89.0 },
  { label:"Week 5", shipments:11860, delivered:11290, failed:288, firstAttempt:89.6 },
  { label:"Week 6", shipments:12847, delivered:12310, failed:264, firstAttempt:90.8 },
];

export const driverPerformance = [
  { name:"Elena Rodriguez", hub:"LA Hub", deliveries:1893, onTime:99, firstAttempt:97, failed:14, rating:5.0, utilisation:92, score:98 },
  { name:"Marcus Webb", hub:"Chicago Hub", deliveries:1240, onTime:98, firstAttempt:95, failed:21, rating:4.9, utilisation:88, score:95 },
  { name:"Priya Nair", hub:"Philadelphia Hub", deliveries:1105, onTime:98, firstAttempt:96, failed:18, rating:4.9, utilisation:84, score:94 },
  { name:"Sarah Chen", hub:"Detroit Hub", deliveries:1432, onTime:97, firstAttempt:94, failed:32, rating:4.9, utilisation:91, score:92 },
  { name:"James Okafor", hub:"Atlanta Hub", deliveries:987, onTime:96, firstAttempt:92, failed:28, rating:4.8, utilisation:79, score:89 },
  { name:"Aisha Bello", hub:"Houston Hub", deliveries:678, onTime:97, firstAttempt:93, failed:16, rating:4.8, utilisation:73, score:88 },
  { name:"David Park", hub:"NYC Hub", deliveries:764, onTime:95, firstAttempt:90, failed:34, rating:4.7, utilisation:68, score:83 },
  { name:"Tom Becker", hub:"Denver Hub", deliveries:892, onTime:93, firstAttempt:88, failed:47, rating:4.6, utilisation:96, score:80 },
];

export const hubPerformance = [
  { hub:"Chicago Hub", code:"CHI", inbound:1240, outbound:1186, dwell:12, scans:4210, accuracy:99.4, damaged:3, onTime:97, score:96 },
  { hub:"Los Angeles Hub", code:"LAX", inbound:1580, outbound:1492, dwell:24, scans:5120, accuracy:98.8, damaged:7, onTime:94, score:91 },
  { hub:"Atlanta Hub", code:"ATL", inbound:980, outbound:1024, dwell:4, scans:3380, accuracy:99.6, damaged:2, onTime:98, score:97 },
  { hub:"New York Hub", code:"NYC", inbound:1340, outbound:1288, dwell:18, scans:4610, accuracy:99.1, damaged:5, onTime:95, score:93 },
  { hub:"Houston Hub", code:"HOU", inbound:720, outbound:695, dwell:2, scans:2410, accuracy:99.7, damaged:1, onTime:99, score:98 },
  { hub:"Denver Hub", code:"DEN", inbound:640, outbound:612, dwell:6, scans:1980, accuracy:98.9, damaged:4, onTime:96, score:92 },
];

export const reportKpis = {
  totalShipments: 12847,
  delivered: 12310,
  active: 1284,
  failed: 264,
  successRate: 96.4,
  firstAttemptRate: 90.8,
  failedRate: 2.05,
  avgDeliveryDays: 1.8,
  onTime: 96.4,
  revenue: 2840000,
};
