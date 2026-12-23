/* Shapes returned by the API (dates arrive as strings). Type-only imports keep server code out of the browser. */
import type { bag, company, driver, exceptionCase, hub, manifest, pod, scanLog, shipment, shipmentEvent, CompanyPrefs, RateCard } from "@/db/schema";
import type { Role } from "./data";

type Json<T> = { [K in keyof T]: T[K] extends Date ? string : T[K] extends Date | null ? string | null : T[K] };

export type Shipment = Json<typeof shipment.$inferSelect> & { driverName: string | null; currentHubName: string | null };
export type ShipmentEvent = Omit<Json<typeof shipmentEvent.$inferSelect>, "companyId" | "shipmentId">;
export type Pod = Json<typeof pod.$inferSelect>;
export type ExceptionCase = Json<typeof exceptionCase.$inferSelect>;

export const isUnaltered = (i: ShipmentDetail["integrity"]) => i.intact && i.statusIntact && i.podIntact !== false;

export type ShipmentList = { items: Shipment[]; total: number; page: number; pageSize: number; counts: Record<string, number> };
export type ShipmentDetail = {
  shipment: Shipment;
  events: ShipmentEvent[];
  integrity: { intact: boolean; brokenAt: number | null; podIntact: boolean | null; statusIntact: boolean };
  pod: Pod | null;
  exceptions: ExceptionCase[];
  fingerprint: string;
};

export type ExceptionRow = Pick<ExceptionCase, "id" | "category" | "severity" | "status" | "description" | "resolution" | "raisedByName" | "dueAt" | "resolvedAt" | "createdAt"> & {
  shipmentId: string; trackingId: string; shipmentStatus: string; senderCity: string; receiverCity: string;
};

export type Driver = Json<typeof driver.$inferSelect> & {
  hubName: string | null; hubCity: string | null; load: { stops: number; kg: number };
  delivered: number; failed: number; onTimePct: number | null;
};

export type Hub = Json<typeof hub.$inferSelect> & { parcels: number; scansToday: number };
export type HubDetail = {
  hub: Json<typeof hub.$inferSelect>;
  parcels: Shipment[];
  bags: (Json<typeof bag.$inferSelect> & { fromName: string; toName: string; onManifest: boolean; items: { shipmentId: string; trackingId: string; city: string }[] })[];
  manifests: (Json<typeof manifest.$inferSelect> & { fromName: string; toName: string; bags: { bagId: string; code: string; parcels: number }[] })[];
  scans: Json<typeof scanLog.$inferSelect>[];
};

export type Company = Omit<Json<typeof company.$inferSelect>, "rateCard" | "prefs"> & { rateCard: RateCard; prefs: CompanyPrefs };

export type Me = {
  user: { id: string; name: string; email: string };
  role: Role;
  company: Company;
  integrations: { google: boolean; email: boolean; courier: boolean };
};

export type Stats = {
  days: number;
  totals: { booked: number; delivered: number; open: number; failed: number; revenuePaise: number; onTimePct: number | null; avgDeliveryHours: number | null };
  byStatus: { label: string; value: number }[];
  byService: { label: string; value: number; revenue: number }[];
  daily: { date: string; booked: number; delivered: number; failed: number; revenue: number }[];
  lanes: { origin: string; destination: string; value: number; onTimePct: number | null; avgHours: number | null }[];
  cities: { label: string; value: number }[];
  atRisk: { id: string; trackingId: string; status: string; city: string; expected: string; lastEvent: string; reason: string }[];
  cod: { pendingPaise: number; collectedPaise: number; openCount: number };
  hubs: { name: string; city: string; capacity: number; parcels: number; scans: number }[];
  exceptions: { open: number; overdue: number; resolved: number };
  drivers: { id: string; name: string; status: string; delivered: number; failed: number; onTimePct: number | null; stops: number; maxStops: number }[];
  activity: { trackingId: string; message: string; actor: string | null; status: string | null; at: string }[];
};

export type Notification = { id: string; type: string; title: string; body: string; trackingId: string | null; createdAt: string; read: boolean };
