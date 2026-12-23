import { z } from "zod";
import { SERVICES, PAYMENT_MODES, PICKUP_WINDOWS, INDIAN_STATES, VEHICLE_TYPES, DRIVER_STATUSES } from "./data";

/** Strips spaces, dashes and a +91 / 91 / 0 prefix. */
export const normalizePhone = (v: string) => v.replace(/[\s\-()]/g, "").replace(/^(\+91|91(?=\d{10}$)|0(?=\d{10}$))/, "");

const text = (label: string, min = 2, max = 120) =>
  z.string({ error: `${label} is required` }).trim().min(min, `${label} is required`).max(max, `${label} is too long`);

export const phone = z.string({ error: "Phone number is required" })
  .transform(normalizePhone)
  .pipe(z.string().regex(/^[2-9]\d{9}$/, "Enter a 10-digit Indian phone number"));

export const pincode = z.string({ error: "PIN code is required" }).trim().regex(/^[1-9]\d{5}$/, "PIN code must be 6 digits");

export const indianState = z.enum(INDIAN_STATES, { error: "Choose a state" });

const optionalText = (max = 200) => z.string().trim().max(max).nullish().transform((v) => v || null);
export const optionalEmail = z.string().trim().toLowerCase().nullish()
  .transform((v) => v || null)
  .pipe(z.email("Enter a valid email address").nullable());

export const party = z.object({
  name: text("Name"),
  phone,
  email: optionalEmail,
  address: text("Address", 5, 300),
  city: text("City", 2, 60),
  state: indianState,
  pincode,
});

const positive = (label: string, max: number) =>
  z.coerce.number({ error: `${label} must be a number` }).positive(`${label} must be more than 0`).max(max, `${label} must be at most ${max}`);

export const shipmentInput = z.object({
  sender: party,
  receiver: party,
  service: z.enum(SERVICES, { error: "Choose a service" }),
  description: text("Package description", 2, 200),
  actualWeight: positive("Weight", 1000),
  lengthCm: positive("Length", 300),
  widthCm: positive("Width", 300),
  heightCm: positive("Height", 300),
  numPackages: z.coerce.number({ error: "Packages must be a whole number" }).int("Packages must be a whole number")
    .min(1, "At least 1 package").max(100, "At most 100 packages"),
  paymentMode: z.enum(PAYMENT_MODES, { error: "Payment mode must be Prepaid or COD" }),
  codAmount: z.coerce.number({ error: "Cash to collect must be a number" }).min(0, "Cash to collect can't be negative")
    .max(1_000_000, "Cash to collect is too large").default(0),
  pickupDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pickup date must be YYYY-MM-DD")
    .refine((v) => !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().startsWith(v), "Pickup date is not a real date"),
  pickupWindow: z.enum(PICKUP_WINDOWS).default(PICKUP_WINDOWS[0]),
}).superRefine((v, ctx) => {
  if (v.paymentMode === "COD" && !(v.codAmount > 0)) ctx.addIssue({ code: "custom", path: ["codAmount"], message: "Enter the cash to collect for a COD shipment" });
});
export type ShipmentInput = z.input<typeof shipmentInput>;

export const driverInput = z.object({
  name: text("Name"),
  phone,
  email: optionalEmail,
  vehicleType: z.enum(VEHICLE_TYPES, { error: "Choose a vehicle type" }),
  vehicleNumber: z.string().trim().toUpperCase().transform((v) => v.replace(/[\s-]/g, ""))
    .pipe(z.string().regex(/^[A-Z0-9]{5,12}$/, "Enter a valid vehicle registration number")),
  capacityKg: positive("Capacity", 30000),
  maxStops: z.coerce.number({ error: "Stops per day must be a whole number" }).int("Stops per day must be a whole number").min(1, "At least 1 stop").max(200, "At most 200 stops"),
  hubId: optionalText(),
  city: optionalText(60),
  state: optionalText(60),
  status: z.enum(DRIVER_STATUSES).default("Available"),
});

export const hubInput = z.object({
  code: z.string().trim().toUpperCase().regex(/^[A-Z0-9-]{2,10}$/, "Code: 2–10 letters or digits"),
  name: text("Hub name"),
  city: text("City", 2, 60),
  state: indianState,
  pincode: pincode.or(z.literal("")).nullish().transform((v) => v || null),
  capacity: z.coerce.number({ error: "Capacity must be a whole number" }).int("Capacity must be a whole number").min(1, "Capacity must be at least 1").max(1_000_000, "Capacity is too large"),
});

export const companyInput = z.object({
  name: text("Company name"),
  gstin: z.string().trim().toUpperCase().nullish().transform((v) => v || null)
    .pipe(z.string().regex(/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/, "Enter a valid 15-character GSTIN or leave it empty").nullable()),
  phone,
  supportEmail: optionalEmail,
  address: optionalText(300),
  city: text("City", 2, 60),
  state: indianState,
  pincode,
});

const rate = z.object({
  base: z.coerce.number().min(0).max(100000),
  perKg: z.coerce.number().min(0).max(100000),
  days: z.coerce.number().int().min(1).max(60),
});

export const rateCardInput = z.object({
  services: z.object({ Standard: rate, Express: rate, Priority: rate }),
  fuelPct: z.coerce.number().min(0).max(100),
  gstPct: z.coerce.number().min(0).max(40),
  handlingPerPackage: z.coerce.number().min(0).max(10000),
  codFee: z.coerce.number().min(0).max(10000),
});

export const prefsInput = z.object({
  emailBookingConfirmation: z.boolean(),
  emailStatusUpdates: z.boolean(),
  requireDeliveryOtp: z.boolean(),
  requirePodPhoto: z.boolean(),
});
