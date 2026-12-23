import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { driver, shipment } from "@/db/schema";
import { ROLES } from "@/lib/data";
import { route } from "@/lib/server/api";
import { routeOrder } from "@/lib/server/dispatch";
import { ownDriverProfile, selectShipments } from "@/lib/server/shipments";
import { requireMember } from "@/lib/server/viewer";

/** A driver's work list. Office staff may view any driver; drivers only themselves. */
export const GET = route(async (req) => {
  const viewer = await requireMember(req.headers, ROLES);
  const isDriver = viewer.role === "driver";
  const all = isDriver ? [] : await db.select({ id: driver.id, name: driver.name }).from(driver)
    .where(and(eq(driver.companyId, viewer.companyId), eq(driver.active, true))).orderBy(driver.name);

  let me = isDriver ? await ownDriverProfile(viewer) : null;
  const wanted = req.nextUrl.searchParams.get("driverId") || all[0]?.id;
  if (!isDriver && wanted) {
    const [row] = await db.select().from(driver).where(and(eq(driver.id, wanted), eq(driver.companyId, viewer.companyId), eq(driver.active, true)));
    me = row ?? null;
  }
  if (!me) return { driver: null, drivers: all, stops: [], doneToday: [] };

  const mine = and(eq(shipment.companyId, viewer.companyId), eq(shipment.driverId, me.id));
  const [open, doneToday] = await Promise.all([
    selectShipments().where(and(mine, sql`${shipment.status} not in ('Delivered','Returned','Cancelled')`)),
    selectShipments().where(and(mine, sql`(${shipment.deliveredAt} at time zone 'Asia/Kolkata')::date = (now() at time zone 'Asia/Kolkata')::date`)),
  ]);
  return { driver: me, drivers: all, stops: routeOrder(open, me.city), doneToday };
});
