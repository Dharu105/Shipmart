import { sql } from "drizzle-orm";
import {
  pgTable, text, timestamp, boolean, integer, bigint, real, jsonb, date,
  uniqueIndex, index, primaryKey,
} from "drizzle-orm/pg-core";

/*
 * All tables enable Row Level Security with no policies. The app connects as the
 * table owner (which bypasses RLS), while anonymous access paths such as
 * Supabase's auto-generated REST API are denied.
 */

const id = () => text("id").primaryKey().$defaultFn(() => crypto.randomUUID());
const ts = (name: string) => timestamp(name, { withTimezone: true, mode: "date" });
const createdAt = () => ts("created_at").notNull().defaultNow();

/* ----------------------------- Authentication ----------------------------- */

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: createdAt(),
  updatedAt: ts("updated_at").notNull().defaultNow(),
}).enableRLS();

export const session = pgTable("session", {
  id: text("id").primaryKey(),
  expiresAt: ts("expires_at").notNull(),
  token: text("token").notNull().unique(),
  createdAt: createdAt(),
  updatedAt: ts("updated_at").notNull().defaultNow(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  /** Set once the emailed one-time code has been entered for this sign-in. */
  otpVerifiedAt: ts("otp_verified_at"),
}, (t) => [index("session_user_idx").on(t.userId)]).enableRLS();

export const account = pgTable("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: ts("access_token_expires_at"),
  refreshTokenExpiresAt: ts("refresh_token_expires_at"),
  scope: text("scope"),
  password: text("password"),
  createdAt: createdAt(),
  updatedAt: ts("updated_at").notNull().defaultNow(),
}, (t) => [index("account_user_idx").on(t.userId)]).enableRLS();

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: ts("expires_at").notNull(),
  createdAt: createdAt(),
  updatedAt: ts("updated_at").notNull().defaultNow(),
}, (t) => [index("verification_identifier_idx").on(t.identifier)]).enableRLS();

export const rateLimit = pgTable("rate_limit", {
  id: text("id").primaryKey(),
  key: text("key").notNull().unique(),
  count: integer("count").notNull(),
  lastRequest: bigint("last_request", { mode: "number" }).notNull(),
}).enableRLS();

/** One active sign-in code per session. */
export const otpCode = pgTable("otp_code", {
  sessionId: text("session_id").primaryKey().references(() => session.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  codeHash: text("code_hash").notNull(),
  expiresAt: ts("expires_at").notNull(),
  attempts: integer("attempts").notNull().default(0),
  lastSentAt: ts("last_sent_at").notNull().defaultNow(),
}, (t) => [index("otp_code_user_idx").on(t.userId)]).enableRLS();

/** Hourly sign-in code limits per email, so signing out or signing up again doesn't reset them. */
export const otpThrottle = pgTable("otp_throttle", {
  email: text("email").primaryKey(),
  windowStart: ts("window_start").notNull(),
  sends: integer("sends").notNull().default(0),
  attempts: integer("attempts").notNull().default(0),
}).enableRLS();

/* ------------------------------- Company ---------------------------------- */

export type RateCard = {
  services: Record<"Standard" | "Express" | "Priority", { base: number; perKg: number; days: number }>;
  fuelPct: number;
  gstPct: number;
  handlingPerPackage: number;
  codFee: number;
};

export type CompanyPrefs = {
  emailBookingConfirmation: boolean;
  emailStatusUpdates: boolean;
  requireDeliveryOtp: boolean;
  requirePodPhoto: boolean;
};

export const company = pgTable("company", {
  id: id(),
  name: text("name").notNull(),
  gstin: text("gstin"),
  phone: text("phone"),
  supportEmail: text("support_email"),
  address: text("address"),
  city: text("city"),
  state: text("state"),
  pincode: text("pincode"),
  rateCard: jsonb("rate_card").$type<RateCard>(),
  prefs: jsonb("prefs").$type<CompanyPrefs>(),
  createdAt: createdAt(),
}).enableRLS();

export const member = pgTable("member", {
  userId: text("user_id").primaryKey().references(() => user.id, { onDelete: "cascade" }),
  companyId: text("company_id").notNull().references(() => company.id, { onDelete: "cascade" }),
  role: text("role").notNull(),
  notificationsReadAt: ts("notifications_read_at"),
  createdAt: createdAt(),
}, (t) => [index("member_company_idx").on(t.companyId)]).enableRLS();

export const invite = pgTable("invite", {
  id: id(),
  companyId: text("company_id").notNull().references(() => company.id, { onDelete: "cascade" }),
  email: text("email").notNull(),
  role: text("role").notNull(),
  invitedByName: text("invited_by_name"),
  expiresAt: ts("expires_at").notNull(),
  createdAt: createdAt(),
}, (t) => [uniqueIndex("invite_company_email_uq").on(t.companyId, t.email), index("invite_email_idx").on(t.email)]).enableRLS();

/* ----------------------------- Network ------------------------------------ */

export const hub = pgTable("hub", {
  id: id(),
  companyId: text("company_id").notNull().references(() => company.id, { onDelete: "cascade" }),
  code: text("code").notNull(),
  name: text("name").notNull(),
  city: text("city").notNull(),
  state: text("state").notNull(),
  pincode: text("pincode"),
  capacity: integer("capacity").notNull().default(500),
  createdAt: createdAt(),
}, (t) => [uniqueIndex("hub_company_code_uq").on(t.companyId, t.code)]).enableRLS();

export const driver = pgTable("driver", {
  id: id(),
  companyId: text("company_id").notNull().references(() => company.id, { onDelete: "cascade" }),
  userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
  name: text("name").notNull(),
  phone: text("phone").notNull(),
  email: text("email"),
  vehicleType: text("vehicle_type").notNull(),
  vehicleNumber: text("vehicle_number").notNull(),
  capacityKg: real("capacity_kg").notNull(),
  maxStops: integer("max_stops").notNull().default(25),
  hubId: text("hub_id").references(() => hub.id, { onDelete: "set null" }),
  city: text("city"),
  state: text("state"),
  status: text("status").notNull().default("Available"),
  active: boolean("active").notNull().default(true),
  createdAt: createdAt(),
}, (t) => [index("driver_company_idx").on(t.companyId), uniqueIndex("driver_company_vehicle_uq").on(t.companyId, t.vehicleNumber).where(sql`active`)]).enableRLS();

/* ----------------------------- Shipments ---------------------------------- */

export const shipment = pgTable("shipment", {
  id: id(),
  companyId: text("company_id").notNull().references(() => company.id, { onDelete: "cascade" }),
  trackingId: text("tracking_id").notNull().unique(),
  status: text("status").notNull().default("Booked"),
  service: text("service").notNull().default("Standard"),

  senderName: text("sender_name").notNull(),
  senderPhone: text("sender_phone").notNull(),
  senderEmail: text("sender_email"),
  senderAddress: text("sender_address").notNull(),
  senderCity: text("sender_city").notNull(),
  senderState: text("sender_state").notNull(),
  senderPincode: text("sender_pincode").notNull(),

  receiverName: text("receiver_name").notNull(),
  receiverPhone: text("receiver_phone").notNull(),
  receiverEmail: text("receiver_email"),
  receiverAddress: text("receiver_address").notNull(),
  receiverCity: text("receiver_city").notNull(),
  receiverState: text("receiver_state").notNull(),
  receiverPincode: text("receiver_pincode").notNull(),

  description: text("description").notNull(),
  actualWeight: real("actual_weight").notNull(),
  lengthCm: real("length_cm").notNull(),
  widthCm: real("width_cm").notNull(),
  heightCm: real("height_cm").notNull(),
  numPackages: integer("num_packages").notNull().default(1),
  volumetricWeight: real("volumetric_weight").notNull(),
  chargeableWeight: real("chargeable_weight").notNull(),

  paymentMode: text("payment_mode").notNull().default("Prepaid"),
  codAmountPaise: integer("cod_amount_paise").notNull().default(0),
  totalPaise: integer("total_paise").notNull(),
  priceLines: jsonb("price_lines").$type<{ label: string; paise: number }[]>().notNull(),

  pickupDate: date("pickup_date").notNull(),
  pickupWindow: text("pickup_window").notNull(),
  expectedDeliveryDate: date("expected_delivery_date").notNull(),

  originHubId: text("origin_hub_id").references(() => hub.id, { onDelete: "set null" }),
  destinationHubId: text("destination_hub_id").references(() => hub.id, { onDelete: "set null" }),
  currentHubId: text("current_hub_id").references(() => hub.id, { onDelete: "set null" }),
  driverId: text("driver_id").references(() => driver.id, { onDelete: "set null" }),

  courierName: text("courier_name"),
  courierTrackingNumber: text("courier_tracking_number"),
  courierTrackerId: text("courier_tracker_id"),
  courierSyncedAt: ts("courier_synced_at"),

  deliveredAt: ts("delivered_at"),
  createdById: text("created_by_id").references(() => user.id, { onDelete: "set null" }),
  createdAt: createdAt(),
  updatedAt: ts("updated_at").notNull().defaultNow(),
}, (t) => [
  index("shipment_company_created_idx").on(t.companyId, t.createdAt),
  index("shipment_company_status_idx").on(t.companyId, t.status),
  index("shipment_driver_idx").on(t.driverId),
]).enableRLS();

export const shipmentEvent = pgTable("shipment_event", {
  id: id(),
  companyId: text("company_id").notNull().references(() => company.id, { onDelete: "cascade" }),
  shipmentId: text("shipment_id").notNull().references(() => shipment.id, { onDelete: "cascade" }),
  seq: integer("seq").notNull(),
  type: text("type").notNull(),
  status: text("status"),
  message: text("message").notNull(),
  location: text("location"),
  source: text("source").notNull(),
  actorName: text("actor_name"),
  externalId: text("external_id"),
  occurredAt: ts("occurred_at").notNull(),
  createdAt: createdAt(),
  prevHash: text("prev_hash"),
  hash: text("hash").notNull(),
}, (t) => [
  uniqueIndex("event_shipment_seq_uq").on(t.shipmentId, t.seq),
  uniqueIndex("event_shipment_external_uq").on(t.shipmentId, t.externalId),
  index("event_company_created_idx").on(t.companyId, t.createdAt),
]).enableRLS();

export const pod = pgTable("pod", {
  shipmentId: text("shipment_id").primaryKey().references(() => shipment.id, { onDelete: "cascade" }),
  companyId: text("company_id").notNull().references(() => company.id, { onDelete: "cascade" }),
  recipientName: text("recipient_name").notNull(),
  relationship: text("relationship").notNull(),
  signature: text("signature").notNull(),
  photo: text("photo"),
  latitude: real("latitude"),
  longitude: real("longitude"),
  accuracy: real("accuracy"),
  otpVerified: boolean("otp_verified").notNull().default(false),
  codCollectedPaise: integer("cod_collected_paise").notNull().default(0),
  capturedByName: text("captured_by_name"),
  capturedAt: ts("captured_at").notNull().defaultNow(),
}).enableRLS();

export const deliveryOtp = pgTable("delivery_otp", {
  shipmentId: text("shipment_id").primaryKey().references(() => shipment.id, { onDelete: "cascade" }),
  codeHash: text("code_hash").notNull(),
  expiresAt: ts("expires_at").notNull(),
  attempts: integer("attempts").notNull().default(0),
  sentAt: ts("sent_at").notNull().defaultNow(),
}).enableRLS();

export const exceptionCase = pgTable("exception_case", {
  id: id(),
  companyId: text("company_id").notNull().references(() => company.id, { onDelete: "cascade" }),
  shipmentId: text("shipment_id").notNull().references(() => shipment.id, { onDelete: "cascade" }),
  category: text("category").notNull(),
  severity: text("severity").notNull(),
  status: text("status").notNull().default("Open"),
  description: text("description").notNull(),
  resolution: text("resolution"),
  raisedByName: text("raised_by_name"),
  dueAt: ts("due_at").notNull(),
  resolvedAt: ts("resolved_at"),
  createdAt: createdAt(),
}, (t) => [index("exception_company_idx").on(t.companyId, t.createdAt)]).enableRLS();

/* ----------------------------- Hub operations ----------------------------- */

export const bag = pgTable("bag", {
  id: id(),
  companyId: text("company_id").notNull().references(() => company.id, { onDelete: "cascade" }),
  code: text("code").notNull(),
  originHubId: text("origin_hub_id").notNull().references(() => hub.id, { onDelete: "cascade" }),
  destinationHubId: text("destination_hub_id").notNull().references(() => hub.id, { onDelete: "cascade" }),
  status: text("status").notNull().default("Open"),
  sealNo: text("seal_no"),
  sealedAt: ts("sealed_at"),
  createdAt: createdAt(),
}, (t) => [uniqueIndex("bag_company_code_uq").on(t.companyId, t.code)]).enableRLS();

export const bagItem = pgTable("bag_item", {
  bagId: text("bag_id").notNull().references(() => bag.id, { onDelete: "cascade" }),
  shipmentId: text("shipment_id").notNull().references(() => shipment.id, { onDelete: "cascade" }),
  createdAt: createdAt(),
}, (t) => [primaryKey({ columns: [t.bagId, t.shipmentId] })]).enableRLS();

export const manifest = pgTable("manifest", {
  id: id(),
  companyId: text("company_id").notNull().references(() => company.id, { onDelete: "cascade" }),
  code: text("code").notNull(),
  originHubId: text("origin_hub_id").notNull().references(() => hub.id, { onDelete: "cascade" }),
  destinationHubId: text("destination_hub_id").notNull().references(() => hub.id, { onDelete: "cascade" }),
  vehicleNumber: text("vehicle_number"),
  status: text("status").notNull().default("Draft"),
  sealNo: text("seal_no"),
  departedAt: ts("departed_at"),
  arrivedAt: ts("arrived_at"),
  createdAt: createdAt(),
}, (t) => [uniqueIndex("manifest_company_code_uq").on(t.companyId, t.code)]).enableRLS();

export const manifestBag = pgTable("manifest_bag", {
  manifestId: text("manifest_id").notNull().references(() => manifest.id, { onDelete: "cascade" }),
  bagId: text("bag_id").notNull().references(() => bag.id, { onDelete: "cascade" }),
}, (t) => [primaryKey({ columns: [t.manifestId, t.bagId] }), uniqueIndex("manifest_bag_bag_uq").on(t.bagId)]).enableRLS();

export const scanLog = pgTable("scan_log", {
  id: id(),
  companyId: text("company_id").notNull().references(() => company.id, { onDelete: "cascade" }),
  hubId: text("hub_id").references(() => hub.id, { onDelete: "cascade" }),
  shipmentId: text("shipment_id").references(() => shipment.id, { onDelete: "set null" }),
  code: text("code").notNull(),
  result: text("result").notNull(),
  detail: text("detail"),
  actorName: text("actor_name"),
  createdAt: createdAt(),
}, (t) => [index("scan_log_company_idx").on(t.companyId, t.createdAt)]).enableRLS();

/* -------------------------------- Activity -------------------------------- */

export const notification = pgTable("notification", {
  id: id(),
  companyId: text("company_id").notNull().references(() => company.id, { onDelete: "cascade" }),
  type: text("type").notNull(),
  title: text("title").notNull(),
  body: text("body").notNull(),
  trackingId: text("tracking_id"),
  createdAt: createdAt(),
}, (t) => [index("notification_company_idx").on(t.companyId, t.createdAt)]).enableRLS();

export const bulkUpload = pgTable("bulk_upload", {
  id: id(),
  companyId: text("company_id").notNull().references(() => company.id, { onDelete: "cascade" }),
  fileName: text("file_name").notNull(),
  totalRows: integer("total_rows").notNull(),
  importedRows: integer("imported_rows").notNull(),
  failedRows: integer("failed_rows").notNull(),
  createdByName: text("created_by_name"),
  createdAt: createdAt(),
}, (t) => [index("bulk_upload_company_idx").on(t.companyId, t.createdAt)]).enableRLS();
