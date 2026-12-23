import { and, eq, gt, lt, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { deliveryOtp, pod } from "@/db/schema";
import { ROLES, formatINR } from "@/lib/data";
import { ApiError, readBody, route } from "@/lib/server/api";
import { codeMatches } from "@/lib/server/codes";
import { podDigest } from "@/lib/server/pod";
import { afterStatusChange, applyStatus, assertTransition, findShipment, lockShipment } from "@/lib/server/shipments";
import { requireMember } from "@/lib/server/viewer";

const image = (max: number) => z.string().max(max, "The image is too large").regex(/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/, "Invalid image");

const body = z.object({
  recipientName: z.string().trim().min(2, "Who received the parcel?").max(120),
  relationship: z.string().trim().min(2).max(40).default("Self"),
  signature: image(300_000).nullish(),
  photo: image(1_200_000).nullish(),
  latitude: z.number().min(-90).max(90).nullish(),
  longitude: z.number().min(-180).max(180).nullish(),
  accuracy: z.number().min(0).nullish(),
  code: z.string().trim().regex(/^\d{6}$/, "The delivery code has 6 digits").nullish().or(z.literal("")),
  codCollected: z.boolean().default(false),
});

export const POST = route(async (req, { id }) => {
  const viewer = await requireMember(req.headers, ROLES);
  const input = await readBody(req, body);
  const row = await findShipment(viewer, id);
  assertTransition(row.status, "Delivered");

  const isDriver = viewer.role === "driver";
  const prefs = viewer.company.prefs;
  if (isDriver && !input.signature) throw new ApiError(400, "Capture the recipient's signature.");
  if (isDriver && prefs.requirePodPhoto && !input.photo) throw new ApiError(400, "Take a delivery photo.");
  if (row.codAmountPaise > 0 && !input.codCollected) throw new ApiError(400, `Collect ${formatINR(row.codAmountPaise)} in cash and confirm it.`);

  // Office staff may record a delivery without the code; it is then shown as not code-verified.
  let otpVerified = false;
  const codeRequired = isDriver && prefs.requireDeliveryOtp && !!row.receiverEmail;
  if (codeRequired && !input.code) throw new ApiError(400, "Ask the recipient for the 6-digit delivery code.");
  if (input.code) {
    // Counted outside the delivery transaction so a wrong guess is never rolled back.
    const [otp] = await db.update(deliveryOtp).set({ attempts: sql`${deliveryOtp.attempts} + 1` })
      .where(and(eq(deliveryOtp.shipmentId, id), lt(deliveryOtp.attempts, 5), gt(deliveryOtp.expiresAt, new Date())))
      .returning();
    if (!otp) throw new ApiError(400, "That delivery code has expired or was tried too often. Send a new one.");
    if (!codeMatches(`delivery:${id}`, input.code, otp.codeHash)) throw new ApiError(400, "That delivery code is incorrect.");
    otpVerified = true;
  }

  const delivered = await db.transaction(async (tx) => {
    const current = await lockShipment(tx, viewer.companyId, id);
    assertTransition(current.status, "Delivered");
    const [proof] = await tx.insert(pod).values({
      shipmentId: id, companyId: viewer.companyId,
      recipientName: input.recipientName, relationship: input.relationship,
      signature: input.signature ?? "", photo: input.photo ?? null,
      latitude: input.latitude ?? null, longitude: input.longitude ?? null, accuracy: input.accuracy ?? null,
      otpVerified, codCollectedPaise: current.codAmountPaise,
      capturedByName: viewer.user.name, capturedAt: new Date(),
    }).returning();
    const result = await applyStatus(tx, current, "Delivered", {
      type: "pod",
      source: isDriver ? "driver" : "staff",
      actorName: viewer.user.name,
      message: otpVerified ? "Delivered and verified with the recipient's code" : "Delivered, proof of delivery recorded",
      externalId: podDigest(proof),
      occurredAt: proof.capturedAt,
    });
    await tx.delete(deliveryOtp).where(eq(deliveryOtp.shipmentId, id));
    return result;
  });
  await afterStatusChange(delivered, viewer.companyId, req.nextUrl.origin);
});
