import { and, desc, eq, or } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { exceptionCase, shipment } from "@/db/schema";
import { EXCEPTION_CATEGORIES, ROLES, SEVERITIES, SLA_HOURS } from "@/lib/data";
import { ApiError, readBody, route } from "@/lib/server/api";
import { appendEvent } from "@/lib/server/events";
import { findShipment, notify } from "@/lib/server/shipments";
import { requireMember } from "@/lib/server/viewer";

export const GET = route(async (req) => {
  const viewer = await requireMember(req.headers);
  return db.select({
    id: exceptionCase.id, category: exceptionCase.category, severity: exceptionCase.severity, status: exceptionCase.status,
    description: exceptionCase.description, resolution: exceptionCase.resolution, raisedByName: exceptionCase.raisedByName,
    dueAt: exceptionCase.dueAt, resolvedAt: exceptionCase.resolvedAt, createdAt: exceptionCase.createdAt,
    shipmentId: shipment.id, trackingId: shipment.trackingId, shipmentStatus: shipment.status,
    senderCity: shipment.senderCity, receiverCity: shipment.receiverCity,
  }).from(exceptionCase).innerJoin(shipment, eq(shipment.id, exceptionCase.shipmentId))
    .where(eq(exceptionCase.companyId, viewer.companyId)).orderBy(desc(exceptionCase.createdAt)).limit(500);
});

const body = z.object({
  shipment: z.string().trim().min(1, "Enter a tracking ID"),
  category: z.enum(EXCEPTION_CATEGORIES, { error: "Choose a category" }),
  severity: z.enum(SEVERITIES),
  description: z.string().trim().min(5, "Describe what happened").max(500),
});

export const POST = route(async (req) => {
  const viewer = await requireMember(req.headers, ROLES);
  const input = await readBody(req, body);
  const [found] = await db.select({ id: shipment.id }).from(shipment).where(and(
    eq(shipment.companyId, viewer.companyId),
    or(eq(shipment.id, input.shipment), eq(shipment.trackingId, input.shipment.toUpperCase())),
  )).limit(1);
  if (!found) throw new ApiError(404, "No shipment with that tracking ID.");
  const row = await findShipment(viewer, found.id);

  await db.transaction(async (tx) => {
    await tx.insert(exceptionCase).values({
      companyId: viewer.companyId, shipmentId: row.id, category: input.category, severity: input.severity,
      description: input.description, raisedByName: viewer.user.name,
      dueAt: new Date(Date.now() + SLA_HOURS[input.severity] * 3_600_000),
    });
    await appendEvent(tx, row, {
      type: "exception", source: viewer.role === "driver" ? "driver" : "staff",
      actorName: viewer.user.name, message: `Exception reported: ${input.category}`,
    });
    await notify(tx, viewer.companyId, input.severity === "Critical" || input.severity === "High" ? "error" : "warning",
      `${input.category}: ${row.trackingId}`, input.description, row.trackingId);
  });
});
