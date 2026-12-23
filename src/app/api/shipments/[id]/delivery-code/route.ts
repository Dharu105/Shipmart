import { eq } from "drizzle-orm";
import { db } from "@/db";
import { deliveryOtp } from "@/db/schema";
import { ROLES } from "@/lib/data";
import { ApiError, route } from "@/lib/server/api";
import { findShipment, sendDeliveryCode } from "@/lib/server/shipments";
import { requireMember } from "@/lib/server/viewer";

export const POST = route(async (req, { id }) => {
  const viewer = await requireMember(req.headers, ROLES);
  const row = await findShipment(viewer, id);
  if (row.status !== "Out for Delivery") throw new ApiError(409, "A delivery code can be sent once the parcel is out for delivery.");
  if (!row.receiverEmail) throw new ApiError(400, "This receiver has no email address.");
  const [existing] = await db.select().from(deliveryOtp).where(eq(deliveryOtp.shipmentId, id));
  if (existing && Date.now() - existing.sentAt.getTime() < 60_000) throw new ApiError(429, "A code was just sent. Wait a minute before sending another.");
  if (!(await sendDeliveryCode(row, viewer.company.name))) throw new ApiError(502, "We couldn't send the email. Try again shortly.");
});
