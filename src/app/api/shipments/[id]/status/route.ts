import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { hub, shipment } from "@/db/schema";
import { ROLES, STATUSES, type Status } from "@/lib/data";
import { ApiError, readBody, route } from "@/lib/server/api";
import { afterStatusChange, applyStatus, assertTransition, findShipment, lockShipment } from "@/lib/server/shipments";
import { requireMember } from "@/lib/server/viewer";

const DRIVER_MAY_SET: Status[] = ["Picked Up", "At Hub", "In Transit", "Out for Delivery", "Delivery Failed"];

const body = z.object({
  status: z.enum(STATUSES),
  note: z.string().trim().max(300).optional(),
  hubId: z.string().optional(),
});

export const POST = route(async (req, { id }) => {
  const viewer = await requireMember(req.headers, ROLES);
  const { status, note, hubId } = await readBody(req, body);
  const isDriver = viewer.role === "driver";
  if (status === "Delivered") throw new ApiError(400, "Capture proof of delivery to mark a parcel delivered.");
  if (isDriver && !DRIVER_MAY_SET.includes(status)) throw new ApiError(403, "Only office staff can make this change.");
  if ((status === "Delivery Failed" || status === "Return Initiated") && !note) throw new ApiError(400, "Add a short reason.");
  await findShipment(viewer, id);

  const updated = await db.transaction(async (tx) => {
    const current = await lockShipment(tx, viewer.companyId, id);
    assertTransition(current.status, status);
    let location: string | null = null;
    let atHub: string | null = null;
    if (hubId) {
      const [h] = await tx.select().from(hub).where(and(eq(hub.id, hubId), eq(hub.companyId, viewer.companyId)));
      if (!h) throw new ApiError(404, "Hub not found.");
      location = `${h.name}, ${h.city}`;
      atHub = h.id;
    }
    const messages: Partial<Record<Status, string>> = {
      "Picked Up": "Parcel picked up from the sender", "At Hub": "Received at hub", "In Transit": "Parcel is in transit",
      "Out for Delivery": "Out for delivery", "Delivery Failed": "Delivery attempt failed",
      "Return Initiated": "Return to sender started", "Returned": "Returned to sender", "Cancelled": "Booking cancelled",
    };
    const result = await applyStatus(tx, current, status, {
      source: isDriver ? "driver" : "staff",
      actorName: viewer.user.name,
      location,
      message: note ? `${messages[status]}: ${note}` : messages[status]!,
    });
    if (status === "At Hub" && atHub) await tx.update(shipment).set({ currentHubId: atHub }).where(eq(shipment.id, id));
    return result;
  });
  await afterStatusChange(updated, viewer.companyId, req.nextUrl.origin);
});
