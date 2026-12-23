import { and, asc, desc, eq, ilike, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { shipment } from "@/db/schema";
import { SERVICES, STATUSES } from "@/lib/data";
import { shipmentInput } from "@/lib/validation";
import { readBody, route } from "@/lib/server/api";
import { bookingEmails, companyHubs, createShipments, notify, selectShipments } from "@/lib/server/shipments";
import { requireMember } from "@/lib/server/viewer";

export const GET = route(async (req) => {
  const viewer = await requireMember(req.headers);
  const p = req.nextUrl.searchParams;
  const page = Math.max(1, Number(p.get("page")) || 1);
  const pageSize = Math.min(500, Math.max(1, Number(p.get("pageSize")) || 10));
  const q = p.get("q")?.trim().slice(0, 80);
  const status = STATUSES.find((s) => s === p.get("status"));
  const service = SERVICES.find((s) => s === p.get("service"));
  const like = q ? `%${q.replace(/[\\%_]/g, "\\$&")}%` : null;

  const where = and(
    eq(shipment.companyId, viewer.companyId),
    status ? eq(shipment.status, status) : undefined,
    p.get("open") === "1" ? sql`${shipment.status} not in ('Delivered','Returned','Cancelled')` : undefined,
    service ? eq(shipment.service, service) : undefined,
    like ? or(
      ilike(shipment.trackingId, like), ilike(shipment.senderName, like), ilike(shipment.receiverName, like),
      ilike(shipment.senderCity, like), ilike(shipment.receiverCity, like), ilike(shipment.receiverPhone, like),
      ilike(shipment.courierTrackingNumber, like),
    ) : undefined,
  );
  const order = {
    newest: desc(shipment.createdAt), oldest: asc(shipment.createdAt),
    "cost-desc": desc(shipment.totalPaise), "cost-asc": asc(shipment.totalPaise),
  }[p.get("sort") ?? "newest"] ?? desc(shipment.createdAt);

  const [items, [{ total }], counts] = await Promise.all([
    selectShipments().where(where).orderBy(order, desc(shipment.id)).limit(pageSize).offset((page - 1) * pageSize),
    db.select({ total: sql<number>`count(*)::int` }).from(shipment).where(where),
    db.select({ status: shipment.status, n: sql<number>`count(*)::int` }).from(shipment)
      .where(eq(shipment.companyId, viewer.companyId)).groupBy(shipment.status),
  ]);
  return { items, total, page, pageSize, counts: Object.fromEntries(counts.map((c) => [c.status, c.n])) };
});

export const POST = route(async (req) => {
  const viewer = await requireMember(req.headers);
  const input = await readBody(req, shipmentInput);
  const hubs = await companyHubs(viewer.companyId);
  const row = await db.transaction(async (tx) => {
    const [created] = await createShipments(tx, viewer, [input], hubs);
    await notify(tx, viewer.companyId, "info", `Booked: ${created.trackingId}`,
      `${created.senderCity} → ${created.receiverCity} · ${created.service}`, created.trackingId);
    return created;
  });
  const emails = await bookingEmails(viewer, row, req.nextUrl.origin);
  return { shipment: row, ...emails };
});
