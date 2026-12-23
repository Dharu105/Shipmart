import { createHash } from "node:crypto";
import { and, asc, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { driver, exceptionCase, pod, shipment, shipmentEvent } from "@/db/schema";
import { OFFICE_ROLES, ROLES, isClosed } from "@/lib/data";
import { optionalEmail, phone } from "@/lib/validation";
import { ApiError, readBody, route } from "@/lib/server/api";
import { appendEvent, statusMatches, verifyChain } from "@/lib/server/events";
import { podDigest } from "@/lib/server/pod";
import { findShipment, lockShipment } from "@/lib/server/shipments";
import { requireMember } from "@/lib/server/viewer";

export const GET = route(async (req, { id }) => {
  const viewer = await requireMember(req.headers, ROLES);
  const row = await findShipment(viewer, id);
  const [events, [proof], exceptions] = await Promise.all([
    db.select().from(shipmentEvent).where(eq(shipmentEvent.shipmentId, id)).orderBy(asc(shipmentEvent.seq)),
    db.select().from(pod).where(eq(pod.shipmentId, id)),
    db.select().from(exceptionCase).where(eq(exceptionCase.shipmentId, id)).orderBy(desc(exceptionCase.createdAt)),
  ]);
  // The proof of delivery is covered by the chain through its digest on the delivery event.
  const chain = verifyChain(events);
  const podIntact = proof ? events.some((e) => e.externalId === podDigest(proof)) : null;
  return {
    shipment: row,
    events: events.map(({ companyId: _c, shipmentId: _s, ...e }) => e),
    integrity: { ...chain, podIntact, statusIntact: statusMatches(row.status, events) },
    pod: proof ?? null,
    exceptions,
    fingerprint: createHash("sha256").update(events.map((e) => e.hash).join("")).digest("hex"),
  };
});

const patch = z.object({
  receiverName: z.string().trim().min(2, "Receiver name is required").max(120).optional(),
  receiverPhone: phone.optional(),
  receiverEmail: optionalEmail.optional(),
  receiverAddress: z.string().trim().min(5, "Address is required").max(300).optional(),
  driverId: z.string().nullable().optional(),
  courierName: z.string().trim().max(60).nullable().optional(),
  courierTrackingNumber: z.string().trim().regex(/^[A-Za-z0-9\-_/.]{5,50}$/, "Enter the courier's tracking number (5–50 characters)").nullable().or(z.literal("")).optional(),
});

export const PATCH = route(async (req, { id }) => {
  const viewer = await requireMember(req.headers, OFFICE_ROLES);
  // Only keys that were actually sent are changed.
  const raw = await readBody(req, z.record(z.string(), z.unknown()));
  const parsed = patch.parse(raw);
  const sent = <K extends keyof typeof parsed>(k: K) => k in raw;

  await db.transaction(async (tx) => {
    const current = await lockShipment(tx, viewer.companyId, id);
    if (isClosed(current.status)) throw new ApiError(409, `This shipment is ${current.status.toLowerCase()} and can't be changed.`);
    const changes: Partial<typeof shipment.$inferInsert> = {};
    const actor = { source: "staff" as const, actorName: viewer.user.name };

    const contact = (["receiverName", "receiverPhone", "receiverEmail", "receiverAddress"] as const).filter((k) => sent(k) && parsed[k] !== current[k]);
    if (contact.length) {
      Object.assign(changes, Object.fromEntries(contact.map((k) => [k, parsed[k]])));
      await appendEvent(tx, current, { ...actor, type: "updated", message: "Receiver details updated" });
    }

    if (sent("driverId") && parsed.driverId !== current.driverId) {
      let name: string | null = null;
      if (parsed.driverId) {
        const [d] = await tx.select().from(driver)
          .where(and(eq(driver.id, parsed.driverId), eq(driver.companyId, viewer.companyId), eq(driver.active, true)));
        if (!d) throw new ApiError(404, "Driver not found.");
        name = d.name;
      }
      changes.driverId = parsed.driverId ?? null;
      await appendEvent(tx, current, { ...actor, type: "assigned", message: name ? `Assigned to ${name}` : "Driver unassigned" });
    }

    if (sent("courierTrackingNumber")) {
      const number = parsed.courierTrackingNumber || null;
      const name = sent("courierName") ? parsed.courierName || null : current.courierName;
      if (number !== current.courierTrackingNumber) {
        Object.assign(changes, { courierTrackingNumber: number, courierName: name, courierTrackerId: null, courierSyncedAt: null });
        await appendEvent(tx, current, { ...actor, type: "updated", message: number ? `Courier tracking added: ${name ?? "Courier"} ${number}` : "Courier tracking removed" });
      } else if (name !== current.courierName) changes.courierName = name;
    }

    if (Object.keys(changes).length) await tx.update(shipment).set({ ...changes, updatedAt: new Date() }).where(eq(shipment.id, id));
  });
});
