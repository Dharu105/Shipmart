import { pgTable, serial, varchar, integer, timestamp, text, boolean, real } from "drizzle-orm/pg-core";

export const shipments = pgTable("shipments", {
  id: serial("id").primaryKey(),
  trackingId: varchar("tracking_id", { length: 32 }).notNull().unique(),
  shipper: varchar("shipper", { length: 120 }).notNull(),
  receiver: varchar("receiver", { length: 120 }).notNull(),
  origin: varchar("origin", { length: 120 }).notNull(),
  destination: varchar("destination", { length: 120 }).notNull(),
  status: varchar("status", { length: 32 }).notNull().default("Pending"),
  service: varchar("service", { length: 32 }).notNull().default("Standard"),
  weightKg: real("weight_kg").notNull().default(1),
  cost: integer("cost").notNull().default(0),
  driver: varchar("driver", { length: 120 }),
  eta: varchar("eta", { length: 64 }),
  // Extended booking details
  senderName: varchar("sender_name", { length: 120 }),
  senderPhone: varchar("sender_phone", { length: 40 }),
  senderEmail: varchar("sender_email", { length: 160 }),
  senderAddress: varchar("sender_address", { length: 300 }),
  senderCity: varchar("sender_city", { length: 120 }),
  senderPin: varchar("sender_pin", { length: 16 }),
  receiverName: varchar("receiver_name", { length: 120 }),
  receiverPhone: varchar("receiver_phone", { length: 40 }),
  receiverEmail: varchar("receiver_email", { length: 160 }),
  receiverAddress: varchar("receiver_address", { length: 300 }),
  receiverCity: varchar("receiver_city", { length: 120 }),
  receiverPin: varchar("receiver_pin", { length: 16 }),
  description: varchar("description", { length: 300 }),
  actualWeight: real("actual_weight"),
  lengthCm: real("length_cm"),
  widthCm: real("width_cm"),
  heightCm: real("height_cm"),
  numPackages: integer("num_packages").default(1),
  volumetricWeight: real("volumetric_weight"),
  chargeableWeight: real("chargeable_weight"),
  pickupDate: varchar("pickup_date", { length: 64 }),
  pickupWindow: varchar("pickup_window", { length: 64 }),
  createdAt: timestamp("created_at").defaultNow(),
});

export const drivers = pgTable("drivers", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 120 }).notNull(),
  vehicle: varchar("vehicle", { length: 120 }).notNull(),
  plate: varchar("plate", { length: 32 }).notNull(),
  status: varchar("status", { length: 32 }).notNull().default("Available"),
  rating: real("rating").notNull().default(4.8),
  deliveries: integer("deliveries").notNull().default(0),
  hub: varchar("hub", { length: 120 }).notNull(),
});

export const exceptions = pgTable("exceptions", {
  id: serial("id").primaryKey(),
  trackingId: varchar("tracking_id", { length: 32 }).notNull(),
  type: varchar("type", { length: 64 }).notNull(),
  severity: varchar("severity", { length: 32 }).notNull().default("Medium"),
  location: varchar("location", { length: 120 }).notNull(),
  status: varchar("status", { length: 32 }).notNull().default("Open"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const notifications = pgTable("notifications", {
  id: serial("id").primaryKey(),
  title: varchar("title", { length: 200 }).notNull(),
  body: text("body"),
  read: boolean("read").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow(),
});
