import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { bulkUpload } from "@/db/schema";
import { shipmentInput } from "@/lib/validation";
import { readBody, route, zodMessage } from "@/lib/server/api";
import { companyHubs, createShipments, notify } from "@/lib/server/shipments";
import { requireMember } from "@/lib/server/viewer";

export const maxDuration = 60;

export const GET = route(async (req) => {
  const viewer = await requireMember(req.headers);
  return db.select().from(bulkUpload).where(eq(bulkUpload.companyId, viewer.companyId)).orderBy(desc(bulkUpload.createdAt)).limit(20);
});

const body = z.object({
  fileName: z.string().trim().min(1).max(200),
  /** `validateOnly` checks every row without creating anything. */
  validateOnly: z.boolean().default(false),
  rows: z.array(z.unknown()).min(1, "The file has no data rows").max(500, "Upload at most 500 rows at a time"),
});

export const POST = route(async (req) => {
  const viewer = await requireMember(req.headers);
  const { fileName, rows, validateOnly } = await readBody(req, body);
  const parsed = rows.map((row, i) => ({ row: i, result: shipmentInput.safeParse(row) }));
  const errors = parsed.flatMap((p) => (p.result.success ? [] : [{ row: p.row, error: zodMessage(p.result.error) }]));
  if (validateOnly) return { errors, valid: rows.length - errors.length };

  const hubs = await companyHubs(viewer.companyId);
  const good = parsed.flatMap((p) => (p.result.success ? [{ row: p.row, input: p.result.data }] : []));
  const created = await db.transaction(async (tx) => {
    const booked = await createShipments(tx, viewer, good.map((g) => g.input), hubs);
    const list = booked.map((s, i) => ({ row: good[i].row, trackingId: s.trackingId }));
    await tx.insert(bulkUpload).values({
      companyId: viewer.companyId, fileName, totalRows: rows.length,
      importedRows: list.length, failedRows: errors.length, createdByName: viewer.user.name,
    });
    if (list.length) await notify(tx, viewer.companyId, "info", "Bulk upload complete", `${list.length} shipment${list.length === 1 ? "" : "s"} booked from ${fileName}`);
    return list;
  });
  return { created, errors };
});
