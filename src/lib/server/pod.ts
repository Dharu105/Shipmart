import "server-only";
import { createHash } from "node:crypto";
import type { pod } from "@/db/schema";

type Proof = typeof pod.$inferSelect;

/** Fingerprint of a proof of delivery, stored on the delivery event so later edits are detectable. */
export function podDigest(p: Proof) {
  const body = JSON.stringify([
    p.shipmentId, p.recipientName, p.relationship, p.signature, p.photo, p.latitude, p.longitude, p.accuracy,
    p.otpVerified, p.codCollectedPaise, p.capturedByName, p.capturedAt.toISOString(),
  ]);
  return `pod:${createHash("sha256").update(body).digest("hex")}`;
}
