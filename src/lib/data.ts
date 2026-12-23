/* Shared constants and helpers (safe to import from client and server). */

export const STATUSES = [
  "Booked", "Picked Up", "At Hub", "In Transit", "Out for Delivery",
  "Delivered", "Delivery Failed", "Return Initiated", "Returned", "Cancelled",
] as const;
export type Status = (typeof STATUSES)[number];

/** Which statuses may follow each status when staff or drivers update a shipment. */
export const NEXT_STATUSES: Record<Status, Status[]> = {
  "Booked": ["Picked Up", "At Hub", "Cancelled"],
  "Picked Up": ["At Hub", "In Transit", "Out for Delivery", "Return Initiated"],
  "At Hub": ["In Transit", "Out for Delivery", "Return Initiated"],
  "In Transit": ["At Hub", "Out for Delivery", "Delivery Failed", "Return Initiated"],
  "Out for Delivery": ["Delivered", "Delivery Failed", "At Hub"],
  "Delivery Failed": ["Out for Delivery", "At Hub", "Return Initiated"],
  "Return Initiated": ["Returned"],
  "Delivered": [],
  "Returned": [],
  "Cancelled": [],
};

export const CLOSED_STATUSES: Status[] = ["Delivered", "Returned", "Cancelled"];
export const isClosed = (s: string) => (CLOSED_STATUSES as string[]).includes(s);

export const PROGRESS: Record<Status, number> = {
  "Booked": 5, "Picked Up": 20, "At Hub": 40, "In Transit": 60, "Out for Delivery": 85,
  "Delivered": 100, "Delivery Failed": 85, "Return Initiated": 60, "Returned": 100, "Cancelled": 0,
};

const STATUS_STYLE: Record<string, [color: string, bg: string]> = {
  "Booked": ["#9E5E16", "#FBF0DD"],
  "Picked Up": ["#49131F", "#EFE4E6"],
  "At Hub": ["#6B4A2B", "#F3ECE0"],
  "In Transit": ["#641E2B", "#F4E7E9"],
  "Out for Delivery": ["#7B2838", "#F6E9EC"],
  "Delivered": ["#256B45", "#E7F3EC"],
  "Delivery Failed": ["#A4232E", "#FBE8EA"],
  "Return Initiated": ["#9C4A28", "#FAECE4"],
  "Returned": ["#9C4A28", "#FAECE4"],
  "Cancelled": ["#81736D", "#F3ECE0"],
  // Exception, severity, bag, manifest and driver states
  "Open": ["#A4232E", "#FBE8EA"], "Investigating": ["#9E5E16", "#FBF0DD"], "Resolved": ["#256B45", "#E7F3EC"],
  "Critical": ["#A4232E", "#FBE8EA"], "High": ["#9C4A28", "#FAECE4"], "Medium": ["#9E5E16", "#FBF0DD"], "Low": ["#81736D", "#F3ECE0"],
  "Sealed": ["#641E2B", "#F4E7E9"], "Draft": ["#9E5E16", "#FBF0DD"], "Dispatched": ["#641E2B", "#F4E7E9"],
  "Arrived": ["#256B45", "#E7F3EC"], "Received": ["#256B45", "#E7F3EC"],
  "Available": ["#256B45", "#E7F3EC"], "On Delivery": ["#641E2B", "#F4E7E9"], "Off Duty": ["#81736D", "#F3ECE0"],
};
export const statusColor = (s: string) => STATUS_STYLE[s]?.[0] ?? "#81736D";
export const statusBg = (s: string) => STATUS_STYLE[s]?.[1] ?? "#F3ECE0";

export const SERVICES = ["Standard", "Express", "Priority"] as const;
export type Service = (typeof SERVICES)[number];

export const PAYMENT_MODES = ["Prepaid", "COD"] as const;
export const PICKUP_WINDOWS = ["9:00 AM – 12:00 PM", "12:00 PM – 3:00 PM", "3:00 PM – 6:00 PM"] as const;
export const VEHICLE_TYPES = ["Two-wheeler", "Three-wheeler", "Mini truck", "Van", "Truck"] as const;
export const DRIVER_STATUSES = ["Available", "On Delivery", "Off Duty"] as const;
export const COURIERS = ["India Post", "Delhivery", "Blue Dart", "DTDC", "Ecom Express", "Xpressbees", "Other"] as const;

export const ROLES = ["owner", "manager", "staff", "driver"] as const;
export type Role = (typeof ROLES)[number];
export const ROLE_LABEL: Record<Role, string> = { owner: "Owner", manager: "Manager", staff: "Operations Staff", driver: "Driver" };
export const OFFICE_ROLES: Role[] = ["owner", "manager", "staff"];
export const ADMIN_ROLES: Role[] = ["owner", "manager"];

export const EXCEPTION_CATEGORIES = ["Delivery Failed", "Address Issue", "Damaged Parcel", "Lost Parcel", "Delay", "Payment / COD", "Customer Refused", "Other"] as const;
export const SEVERITIES = ["Critical", "High", "Medium", "Low"] as const;
export type Severity = (typeof SEVERITIES)[number];
/** Resolution targets in hours. */
export const SLA_HOURS: Record<Severity, number> = { Critical: 4, High: 12, Medium: 24, Low: 72 };
export const EXCEPTION_STATUSES = ["Open", "Investigating", "Resolved"] as const;

/* ------------------------------- India ------------------------------------ */

export const INDIAN_STATES = [
  "Andaman and Nicobar Islands", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chandigarh", "Chhattisgarh",
  "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jammu and Kashmir",
  "Jharkhand", "Karnataka", "Kerala", "Ladakh", "Lakshadweep", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya",
  "Mizoram", "Nagaland", "Odisha", "Puducherry", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura",
  "Uttar Pradesh", "Uttarakhand", "West Bengal",
] as const;

/** First digit of a PIN code identifies the postal zone. Used for a soft mismatch warning. */
const PIN_ZONES: Record<string, string[]> = {
  "1": ["Delhi", "Haryana", "Punjab", "Himachal Pradesh", "Jammu and Kashmir", "Ladakh", "Chandigarh"],
  "2": ["Uttar Pradesh", "Uttarakhand"],
  "3": ["Rajasthan", "Gujarat", "Dadra and Nagar Haveli and Daman and Diu"],
  "4": ["Maharashtra", "Goa", "Madhya Pradesh", "Chhattisgarh", "Dadra and Nagar Haveli and Daman and Diu"],
  "5": ["Andhra Pradesh", "Telangana", "Karnataka", "Puducherry"],
  "6": ["Tamil Nadu", "Kerala", "Puducherry", "Lakshadweep"],
  "7": ["West Bengal", "Odisha", "Assam", "Arunachal Pradesh", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Tripura", "Sikkim", "Andaman and Nicobar Islands"],
  "8": ["Bihar", "Jharkhand"],
};
export const pinMatchesState = (pin: string, state: string) => {
  const zone = PIN_ZONES[pin?.[0] ?? ""];
  return !zone || !state || zone.includes(state);
};

/** name → [state, latitude, longitude] */
export const CITIES: Record<string, [state: string, lat: number, lon: number]> = {
  "Delhi": ["Delhi", 28.61, 77.21], "Mumbai": ["Maharashtra", 19.08, 72.88], "Bengaluru": ["Karnataka", 12.97, 77.59],
  "Hyderabad": ["Telangana", 17.39, 78.49], "Ahmedabad": ["Gujarat", 23.02, 72.57], "Chennai": ["Tamil Nadu", 13.08, 80.27],
  "Kolkata": ["West Bengal", 22.57, 88.36], "Pune": ["Maharashtra", 18.52, 73.86], "Jaipur": ["Rajasthan", 26.91, 75.79],
  "Surat": ["Gujarat", 21.17, 72.83], "Lucknow": ["Uttar Pradesh", 26.85, 80.95], "Kanpur": ["Uttar Pradesh", 26.45, 80.33],
  "Nagpur": ["Maharashtra", 21.15, 79.09], "Indore": ["Madhya Pradesh", 22.72, 75.86], "Bhopal": ["Madhya Pradesh", 23.26, 77.41],
  "Visakhapatnam": ["Andhra Pradesh", 17.69, 83.22], "Patna": ["Bihar", 25.59, 85.14], "Vadodara": ["Gujarat", 22.31, 73.18],
  "Ludhiana": ["Punjab", 30.90, 75.86], "Agra": ["Uttar Pradesh", 27.18, 78.01], "Nashik": ["Maharashtra", 20.00, 73.79],
  "Coimbatore": ["Tamil Nadu", 11.02, 76.96], "Kochi": ["Kerala", 9.93, 76.27], "Madurai": ["Tamil Nadu", 9.93, 78.12],
  "Varanasi": ["Uttar Pradesh", 25.32, 82.97], "Chandigarh": ["Chandigarh", 30.73, 76.78], "Guwahati": ["Assam", 26.14, 91.74],
  "Bhubaneswar": ["Odisha", 20.30, 85.82], "Mysuru": ["Karnataka", 12.30, 76.64], "Thiruvananthapuram": ["Kerala", 8.52, 76.94],
  "Tiruchirappalli": ["Tamil Nadu", 10.79, 78.70], "Salem": ["Tamil Nadu", 11.66, 78.15], "Vijayawada": ["Andhra Pradesh", 16.51, 80.65],
  "Ranchi": ["Jharkhand", 23.34, 85.31], "Raipur": ["Chhattisgarh", 21.25, 81.63], "Amritsar": ["Punjab", 31.63, 74.87],
  "Dehradun": ["Uttarakhand", 30.32, 78.03], "Jodhpur": ["Rajasthan", 26.24, 73.02], "Rajkot": ["Gujarat", 22.30, 70.80],
  "Noida": ["Uttar Pradesh", 28.54, 77.39], "Gurugram": ["Haryana", 28.46, 77.03], "Faridabad": ["Haryana", 28.41, 77.31],
  "Ghaziabad": ["Uttar Pradesh", 28.67, 77.45], "Thane": ["Maharashtra", 19.22, 72.98], "Puducherry": ["Puducherry", 11.94, 79.81],
  "Tirupati": ["Andhra Pradesh", 13.63, 79.42], "Vellore": ["Tamil Nadu", 12.92, 79.13], "Hosur": ["Tamil Nadu", 12.74, 77.83],
  "Erode": ["Tamil Nadu", 11.34, 77.72], "Tiruppur": ["Tamil Nadu", 11.11, 77.34], "Tirunelveli": ["Tamil Nadu", 8.71, 77.76],
  "Mangaluru": ["Karnataka", 12.91, 74.86], "Hubballi": ["Karnataka", 15.36, 75.12], "Warangal": ["Telangana", 17.97, 79.59],
  "Guntur": ["Andhra Pradesh", 16.31, 80.44], "Nellore": ["Andhra Pradesh", 14.44, 79.99], "Jamshedpur": ["Jharkhand", 22.80, 86.20],
  "Siliguri": ["West Bengal", 26.73, 88.40], "Srinagar": ["Jammu and Kashmir", 34.08, 74.80], "Jammu": ["Jammu and Kashmir", 32.73, 74.86],
  "Panaji": ["Goa", 15.50, 73.83], "Gwalior": ["Madhya Pradesh", 26.22, 78.18], "Jabalpur": ["Madhya Pradesh", 23.18, 79.95],
  "Udaipur": ["Rajasthan", 24.59, 73.71], "Kolhapur": ["Maharashtra", 16.70, 74.24],
};

export const cityCoords = (city?: string | null): { lat: number; lon: number } | null => {
  if (!city) return null;
  const key = Object.keys(CITIES).find((c) => c.toLowerCase() === city.trim().toLowerCase());
  return key ? { lat: CITIES[key][1], lon: CITIES[key][2] } : null;
};

export function distanceKm(a: { lat: number; lon: number }, b: { lat: number; lon: number }) {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad, dLon = (b.lon - a.lon) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  return Math.round(12742 * Math.asin(Math.sqrt(h)));
}

/* ----------------------------- Formatting --------------------------------- */

const TZ = "Asia/Kolkata";

export const formatINR = (paise: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: paise % 100 ? 2 : 0 }).format(paise / 100);

export const formatDate = (v: string | Date | null | undefined) =>
  v ? new Date(v).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: TZ }) : "—";

export const formatDateTime = (v: string | Date | null | undefined) =>
  v ? new Date(v).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true, timeZone: TZ }) : "—";

export function timeAgo(v: string | Date) {
  const s = Math.max(0, (Date.now() - new Date(v).getTime()) / 1000);
  if (s < 60) return "now";
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  return `${Math.floor(s / 86400)}d`;
}

/** Today's date in India as YYYY-MM-DD. */
export const todayIST = (offsetDays = 0) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" })
    .format(new Date(Date.now() + offsetDays * 86_400_000));

export const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("") || "?";

/** Builds a CSV file body. Values are quoted, and formula-like text is neutralised for spreadsheets. */
export const plural = (n: number, word: string, many = `${word}s`) => `${n} ${n === 1 ? word : many}`;

export function toCsv(rows: (string | number | null | undefined)[][]) {
  return rows
    .map((r) => r.map((v) => {
      let s = v === null || v === undefined ? "" : String(v);
      if (typeof v === "string" && /^[=+\-@\t\r]/.test(s)) s = "'" + s;
      return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    }).join(","))
    .join("\r\n");
}
