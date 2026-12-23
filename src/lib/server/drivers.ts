import "server-only";
import { and, asc, eq, sql } from "drizzle-orm";
import { db, type Tx } from "@/db";
import { driver, hub, invite, member, shipment, user } from "@/db/schema";
import { appUrl } from "./config";
import { template, trySendMail } from "./mail";
import { driverLoads } from "./shipments";
import type { Viewer } from "./viewer";

/** Active drivers with their current load and delivery record. */
export async function driversWithStats(companyId: string) {
  const [rows, loads, history] = await Promise.all([
    db.select({ driver, hubName: hub.name, hubCity: hub.city, hubPincode: hub.pincode }).from(driver)
      .leftJoin(hub, eq(hub.id, driver.hubId))
      .where(and(eq(driver.companyId, companyId), eq(driver.active, true))).orderBy(asc(driver.name)),
    driverLoads(companyId),
    db.select({
      driverId: shipment.driverId,
      delivered: sql<number>`count(*) filter (where ${shipment.status} = 'Delivered')::int`,
      onTime: sql<number>`count(*) filter (where ${shipment.status} = 'Delivered' and (${shipment.deliveredAt} at time zone 'Asia/Kolkata')::date <= ${shipment.expectedDeliveryDate})::int`,
      failed: sql<number>`count(*) filter (where ${shipment.status} = 'Delivery Failed')::int`,
      outNow: sql<number>`count(*) filter (where ${shipment.status} = 'Out for Delivery')::int`,
    }).from(shipment).where(eq(shipment.companyId, companyId)).groupBy(shipment.driverId),
  ]);
  const past = new Map(history.map((h) => [h.driverId, h]));
  return rows.map(({ driver: d, ...hubInfo }) => {
    const h = past.get(d.id);
    return {
      ...d,
      ...hubInfo,
      // "Off Duty" is set by a person; otherwise the status follows the work.
      status: d.status === "Off Duty" ? "Off Duty" : h?.outNow ? "On Delivery" : "Available",
      load: loads.get(d.id) ?? { stops: 0, kg: 0 },
      delivered: h?.delivered ?? 0,
      failed: h?.failed ?? 0,
      onTimePct: h?.delivered ? Math.round((h.onTime / h.delivered) * 100) : null,
    };
  });
}

export async function createInvite(tx: Tx | typeof db, viewer: Viewer, email: string, role: string) {
  const expiresAt = new Date(Date.now() + 14 * 24 * 3_600_000);
  const [row] = await tx.insert(invite).values({ companyId: viewer.companyId, email, role, expiresAt, invitedByName: viewer.user.name })
    .onConflictDoUpdate({ target: [invite.companyId, invite.email], set: { role, expiresAt, invitedByName: viewer.user.name } })
    .returning();
  return row;
}

export const sendInviteEmail = (viewer: Viewer, email: string, role: string, origin: string) =>
  trySendMail(template({
    to: email,
    subject: `${viewer.user.name} invited you to ${viewer.company.name} on ShipSmart 360`,
    heading: `Join ${viewer.company.name}`,
    lines: [`You've been invited as ${role}.`, `Sign up or sign in with ${email} to accept. The invitation expires in 14 days.`],
    link: { label: "Accept invitation", url: appUrl(origin) },
  }));

/** The member of this company who signs in with this email, if any. */
export async function memberByEmail(companyId: string, email: string) {
  const [row] = await db.select({ userId: user.id, role: member.role }).from(user)
    .innerJoin(member, eq(member.userId, user.id))
    .where(and(eq(user.email, email), eq(member.companyId, companyId))).limit(1);
  return row ?? null;
}
