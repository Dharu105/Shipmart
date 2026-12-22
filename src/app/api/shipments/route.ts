import { db } from "@/db";
import { shipments } from "@/db/schema";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const rows = await db.select().from(shipments).limit(200);
    return NextResponse.json(rows);
  } catch (err) {
    console.error("GET /api/shipments error:", err);
    return NextResponse.json(
      { error: "Database connection unavailable. Unable to load shipments." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const b = await req.json();
    const trackingId = typeof b.trackingId === "string" ? b.trackingId.trim() : "";
    const shipper = typeof b.shipper === "string" ? b.shipper.trim() : "";
    const receiver = typeof b.receiver === "string" ? b.receiver.trim() : "";
    const origin = typeof b.origin === "string" ? b.origin.trim() : "";
    const destination = typeof b.destination === "string" ? b.destination.trim() : "";

    if (!trackingId || !shipper || !receiver || !origin || !destination) {
      return NextResponse.json(
        { error: "Missing required fields: trackingId, shipper, receiver, origin, and destination are required." },
        { status: 400 }
      );
    }

    const [row] = await db.insert(shipments).values({
      trackingId,
      shipper,
      receiver,
      origin,
      destination,
      status: b.status || "Pending",
      service: b.service || "Standard",
      weightKg: Number(b.weightKg) || 1,
      cost: Math.round(Number(b.cost) || 0),
      senderName: b.senderName, senderPhone: b.senderPhone, senderEmail: b.senderEmail,
      senderAddress: b.senderAddress, senderCity: b.senderCity, senderPin: b.senderPin,
      receiverName: b.receiverName, receiverPhone: b.receiverPhone, receiverEmail: b.receiverEmail,
      receiverAddress: b.receiverAddress, receiverCity: b.receiverCity, receiverPin: b.receiverPin,
      description: b.description, actualWeight: b.actualWeight,
      lengthCm: b.lengthCm, widthCm: b.widthCm, heightCm: b.heightCm, numPackages: b.numPackages || 1,
      volumetricWeight: b.volumetricWeight, chargeableWeight: b.chargeableWeight,
      pickupDate: b.pickupDate, pickupWindow: b.pickupWindow,
    }).returning();
    return NextResponse.json(row, { status: 201 });
  } catch (err) {
    console.error("POST /api/shipments error:", err);
    return NextResponse.json(
      { error: "Failed to save shipment to the database. Please verify database connectivity." },
      { status: 500 }
    );
  }
}
