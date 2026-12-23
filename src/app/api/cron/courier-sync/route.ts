import { and, isNotNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { shipment } from "@/db/schema";
import { ApiError, route } from "@/lib/server/api";
import { features } from "@/lib/server/config";
import { syncCourier } from "@/lib/server/courier";
import { afterStatusChange } from "@/lib/server/shipments";

export const maxDuration = 60;

/** Refreshes courier updates for open parcels. Called by a scheduler with CRON_SECRET. */
export const GET = route(async (req) => {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) throw new ApiError(401, "Not allowed.");
  if (!features().courier) return { synced: 0, note: "Courier tracking is not configured." };

  const due = await db.select().from(shipment)
    .where(and(isNotNull(shipment.courierTrackingNumber), sql`${shipment.status} not in ('Delivered','Returned','Cancelled')`))
    .orderBy(sql`${shipment.courierSyncedAt} asc nulls first`).limit(40);

  const started = Date.now();
  let synced = 0, failed = 0;
  for (const row of due) {
    if (Date.now() - started > 45_000) break;
    try {
      const result = await syncCourier(row);
      if (result.status !== row.status) await afterStatusChange({ ...row, status: result.status }, row.companyId, req.nextUrl.origin);
      synced++;
    } catch (error) {
      failed++;
      const { message, cause } = error as Error;
      console.error(`Courier sync failed for ${row.trackingId}:`, message, (cause as Error | undefined)?.message ?? "");
    }
  }
  return { synced, failed };
});
