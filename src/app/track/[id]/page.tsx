import { createHash } from "node:crypto";
import { asc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import { CheckCircle2, ShieldAlert, ShieldCheck, Ship } from "lucide-react";
import { db } from "@/db";
import { company, pod, shipment, shipmentEvent } from "@/db/schema";
import { journeyPoints, RouteMap } from "@/components/route-map";
import { formatDate, formatDateTime, statusBg, statusColor } from "@/lib/data";
import { statusMatches, verifyChain } from "@/lib/server/events";
import { podDigest } from "@/lib/server/pod";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Track a parcel · ShipSmart 360", robots: { index: false, follow: false } };

/** What a member of the public may see: no names, phone numbers, addresses or staff notes. */
async function load(trackingId: string) {
  if (!/^SS[0-9A-Z]{6,20}$/.test(trackingId)) return null;
  const [row] = await db.select({ shipment, companyName: company.name, supportEmail: company.supportEmail })
    .from(shipment).innerJoin(company, eq(company.id, shipment.companyId)).where(eq(shipment.trackingId, trackingId)).limit(1);
  if (!row) return null;
  const [events, [proof]] = await Promise.all([
    db.select().from(shipmentEvent).where(eq(shipmentEvent.shipmentId, row.shipment.id)).orderBy(asc(shipmentEvent.seq)),
    db.select().from(pod).where(eq(pod.shipmentId, row.shipment.id)),
  ]);
  const intact = verifyChain(events).intact && statusMatches(row.shipment.status, events)
    && (!proof || events.some((e) => e.externalId === podDigest(proof)));
  const PUBLIC: Record<string, string> = {
    Booked: "Booking confirmed", "Picked Up": "Picked up from the sender", "At Hub": "Arrived at a hub", "In Transit": "On the way",
    "Out for Delivery": "Out for delivery", Delivered: "Delivered", "Delivery Failed": "Delivery attempt unsuccessful",
    "Return Initiated": "Being returned to the sender", Returned: "Returned to the sender", Cancelled: "Booking cancelled",
  };
  const visible = events.filter((e) => e.type === "courier" || e.type === "scan" || e.status).map((e) => ({
    id: e.id,
    status: e.status,
    text: e.type === "courier" ? e.message : PUBLIC[e.status ?? ""] ?? (e.location ? "Scanned at a hub" : "Update"),
    location: e.location,
    at: e.occurredAt,
  }));
  return { ...row, events, visible, intact, fingerprint: createHash("sha256").update(events.map((e) => e.hash).join("")).digest("hex") };
}

export default async function TrackPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await load(decodeURIComponent(id).toUpperCase()).catch((e) => {
    console.error("Public tracking failed:", e);
    return "error" as const;
  });

  return (
    <div className="min-h-screen bg-[#F8F3E9] p-4 sm:p-8">
      <div className="max-w-2xl mx-auto space-y-5 anim-in">
        <header className="flex items-center gap-2.5 text-[#49131F]"><Ship size={22} /><span className="font-display font-bold text-[20px]">ShipSmart 360</span></header>
        {data === "error" || !data ? (
          <div className="bg-[#FFFDF8] border border-[#E8DED0] rounded-2xl p-8 text-center">
            <h1 className="font-display font-bold text-[20px]">{data === "error" ? "Tracking is unavailable right now" : "We couldn't find that parcel"}</h1>
            <p className="text-[13px] text-[#81736D] mt-2">{data === "error" ? "Please try again in a few minutes." : "Check the tracking ID in your email or on the label."}</p>
          </div>
        ) : (
          <>
            <div className="bg-[#FFFDF8] border border-[#E8DED0] rounded-2xl overflow-hidden">
              <div className="p-5 sm:p-6">
                <div className="text-[12px] text-[#81736D]">{data.companyName}</div>
                <h1 className="mono font-bold text-[20px] text-[#641E2B] mt-0.5">{data.shipment.trackingId}</h1>
                <div className="flex flex-wrap items-center gap-2.5 mt-3">
                  <span className="px-3 py-1.5 rounded-full text-[13px] font-bold" style={{ background: statusBg(data.shipment.status), color: statusColor(data.shipment.status) }}>{data.shipment.status}</span>
                  <span className="text-[13px] font-semibold">{data.shipment.senderCity} → {data.shipment.receiverCity}</span>
                </div>
                <div className="text-[13px] text-[#81736D] mt-2">
                  {data.shipment.deliveredAt ? `Delivered ${formatDateTime(data.shipment.deliveredAt)}` : ["Cancelled", "Returned"].includes(data.shipment.status) ? null : `Expected by ${formatDate(data.shipment.expectedDeliveryDate)}`}
                </div>
                {data.shipment.courierTrackingNumber && <div className="text-[12px] text-[#81736D] mt-1">{data.shipment.courierName ?? "Courier"} reference <span className="mono font-bold text-[#302421]">{data.shipment.courierTrackingNumber}</span></div>}
              </div>
              <RouteMap {...journeyPoints(data.shipment, data.events)} />
            </div>
            <div className="bg-[#FFFDF8] border border-[#E8DED0] rounded-2xl p-5 sm:p-6">
              <h2 className="font-display font-bold text-[16px] mb-4">History</h2>
              <ol className="space-y-3 border-l-2 border-[#E8DED0] ml-1.5 pl-4">
                {[...data.visible].reverse().map((e) => (
                  <li key={e.id} className="relative">
                    <span className="absolute -left-[23px] top-1 w-2.5 h-2.5 rounded-full" style={{ background: statusColor(e.status ?? "") }} />
                    <div className="text-[13px] font-semibold text-[#302421]">{e.text}</div>
                    <div className="text-[11px] text-[#81736D]">{[formatDateTime(e.at), e.location].filter(Boolean).join(" · ")}</div>
                  </li>
                ))}
              </ol>
            </div>
            <div className={`rounded-2xl border p-4 text-[12px] ${data.intact ? "bg-[#E7F3EC] border-[#256B45]/20 text-[#256B45]" : "bg-[#FBE8EA] border-[#A4232E]/25 text-[#A4232E]"}`}>
              <div className="font-bold flex items-center gap-2">{data.intact ? <><ShieldCheck size={16} /> TrustProof: history verified, nothing has been changed</> : <><ShieldAlert size={16} /> TrustProof: this record has been altered</>}</div>
              <div className="mono text-[10px] break-all mt-1.5 opacity-80">Fingerprint {data.fingerprint}</div>
            </div>
            {data.supportEmail && <p className="text-[12px] text-[#81736D] text-center flex items-center justify-center gap-1.5"><CheckCircle2 size={13} /> Questions? Email <a className="font-bold text-[#641E2B]" href={`mailto:${data.supportEmail}`}>{data.supportEmail}</a></p>}
          </>
        )}
      </div>
    </div>
  );
}
