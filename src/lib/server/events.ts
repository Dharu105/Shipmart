import "server-only";
import { createHmac } from "node:crypto";
import { desc, eq } from "drizzle-orm";
import type { Tx } from "@/db";
import { shipment, shipmentEvent } from "@/db/schema";
import type { Status } from "@/lib/data";
import { authSecret } from "./config";

export type EventInput = {
  type: "booked" | "status" | "scan" | "assigned" | "updated" | "courier" | "pod" | "exception" | "note";
  message: string;
  source: "staff" | "driver" | "hub" | "courier" | "system";
  status?: Status | null;
  location?: string | null;
  actorName?: string | null;
  occurredAt?: Date;
  externalId?: string | null;
};

type Hashed = Pick<typeof shipmentEvent.$inferSelect,
  "shipmentId" | "seq" | "type" | "status" | "message" | "location" | "source" | "actorName" | "externalId" | "occurredAt">;

/**
 * Each event's hash covers its content and the previous hash. Editing, removing or
 * reordering an earlier row in the database breaks verification.
 */
export function eventHash(prevHash: string | null, e: Hashed) {
  return createHmac("sha256", process.env.TRUSTPROOF_SECRET || authSecret())
    .update(JSON.stringify([prevHash, e.shipmentId, e.seq, e.type, e.status, e.message, e.location, e.source, e.actorName, e.externalId, e.occurredAt.toISOString()]))
    .digest("hex");
}

function eventRow(target: { id: string; companyId: string }, input: EventInput, last?: { seq: number; hash: string }) {
  const row = {
    companyId: target.companyId,
    shipmentId: target.id,
    seq: (last?.seq ?? 0) + 1,
    type: input.type,
    status: input.status ?? null,
    message: input.message,
    location: input.location ?? null,
    source: input.source,
    actorName: input.actorName ?? null,
    externalId: input.externalId ?? null,
    occurredAt: input.occurredAt ?? new Date(),
    prevHash: last?.hash ?? null,
  };
  return { ...row, hash: eventHash(row.prevHash, row) };
}

/** The opening entry of shipments created in this same transaction, written in one statement. */
export async function firstEvents(tx: Tx, entries: { target: { id: string; companyId: string }; input: EventInput }[]) {
  await tx.insert(shipmentEvent).values(entries.map((e) => eventRow(e.target, e.input)));
}

export async function appendEvent(tx: Tx, target: { id: string; companyId: string }, input: EventInput) {
  // Lock the shipment so concurrent updates can't reuse a sequence number.
  await tx.select({ id: shipment.id }).from(shipment).where(eq(shipment.id, target.id)).for("update");
  const [last] = await tx.select({ seq: shipmentEvent.seq, hash: shipmentEvent.hash }).from(shipmentEvent)
    .where(eq(shipmentEvent.shipmentId, target.id)).orderBy(desc(shipmentEvent.seq)).limit(1);

  const [saved] = await tx.insert(shipmentEvent).values(eventRow(target, input, last)).returning();
  return saved;
}

/**
 * Dropping the newest entries leaves a shorter but valid chain, so the parcel's current
 * status must also agree with the latest sealed status.
 */
export function statusMatches(status: string, events: { status: string | null }[]) {
  return events.findLast((e) => e.status)?.status === status;
}

/** `events` must be ordered by sequence number. */
export function verifyChain(events: (typeof shipmentEvent.$inferSelect)[]) {
  let prev: string | null = null;
  for (let i = 0; i < events.length; i++) {
    const e = events[i];
    if (e.seq !== i + 1 || e.prevHash !== prev || eventHash(prev, e) !== e.hash) return { intact: false, brokenAt: e.seq };
    prev = e.hash;
  }
  return { intact: true, brokenAt: null };
}
