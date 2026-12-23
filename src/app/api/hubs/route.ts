import { asc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { hub, scanLog, shipment } from "@/db/schema";
import { ADMIN_ROLES } from "@/lib/data";
import { hubInput } from "@/lib/validation";
import { readBody, route } from "@/lib/server/api";
import { requireMember } from "@/lib/server/viewer";

export const GET = route(async (req) => {
  const viewer = await requireMember(req.headers);
  const [hubs, parcels, scans] = await Promise.all([
    db.select().from(hub).where(eq(hub.companyId, viewer.companyId)).orderBy(asc(hub.name)),
    db.select({ hubId: shipment.currentHubId, n: sql<number>`count(*)::int` }).from(shipment)
      .where(eq(shipment.companyId, viewer.companyId)).groupBy(shipment.currentHubId),
    db.select({ hubId: scanLog.hubId, n: sql<number>`count(*)::int` }).from(scanLog)
      .where(sql`${scanLog.companyId} = ${viewer.companyId} and (${scanLog.createdAt} at time zone 'Asia/Kolkata')::date = (now() at time zone 'Asia/Kolkata')::date`)
      .groupBy(scanLog.hubId),
  ]);
  return hubs.map((h) => ({
    ...h,
    parcels: parcels.find((p) => p.hubId === h.id)?.n ?? 0,
    scansToday: scans.find((s) => s.hubId === h.id)?.n ?? 0,
  }));
});

export const POST = route(async (req) => {
  const viewer = await requireMember(req.headers, ADMIN_ROLES);
  const input = await readBody(req, hubInput);
  const [row] = await db.insert(hub).values({ ...input, companyId: viewer.companyId }).returning();
  return row;
});
