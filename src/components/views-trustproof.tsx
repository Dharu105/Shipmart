"use client";
import { ShieldCheck, ShieldAlert, FileText, Link2, MapPin, KeyRound, PenLine, Camera, Package } from "lucide-react";
import { useApi } from "@/lib/api-client";
import { formatDateTime, formatINR } from "@/lib/data";
import { downloadCertificate } from "@/lib/pdf";
import { isUnaltered, type ShipmentDetail, type ShipmentList } from "@/lib/types";
import { useApp } from "./app-context";
import { RefSearch, useShipmentByRef } from "./lookup";
import { trackingLink } from "./shipment-drawer";
import { Badge, btnGhost, btnPrimary, Card, Empty, ErrorNote, PageHead, Spinner } from "./ui";

export function TrustProof() {
  const { go, param } = useApp();
  const found = useShipmentByRef(param);
  const delivered = useApi<ShipmentList>("/api/shipments?status=Delivered&pageSize=10");

  return (
    <div className="anim-in">
      <PageHead title="TrustProof" sub="Tamper-evident delivery records: every entry is sealed to the one before it" />
      <RefSearch initial={param} onSearch={(ref) => (ref === param ? found.reload() : go("trustproof", ref))} placeholder="Tracking ID to verify" action="Verify">
        {!!delivered.data?.items.length && (
          <div className="mt-3.5 flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold text-[#81736D] uppercase tracking-wider">Recently delivered:</span>
            {delivered.data.items.map((s) => <button key={s.id} onClick={() => go("trustproof", s.trackingId)} className={`mono text-[11px] font-bold px-2.5 py-1.5 rounded-lg cursor-pointer ${param.toUpperCase() === s.trackingId ? "bg-[#49131F] text-[#F8F3E9]" : "bg-[#F3ECE0] text-[#81736D] hover:text-[#302421]"}`}>{s.trackingId}</button>)}
          </div>
        )}
      </RefSearch>
      <ErrorNote className="mb-4" message={found.error} onRetry={found.reload} />
      {found.loading && <Spinner label="Checking the record…" />}
      {found.notFound && <Card><Empty icon={Package} title={`No shipment found for “${param}”`} /></Card>}
      {!param && <Card><Empty icon={ShieldCheck} title="Verify a delivery" text="Each scan and status change is hashed together with the previous one. If anyone edits or removes an entry in the database, the check fails." /></Card>}
      {found.detail && <Proof detail={found.detail} />}
    </div>
  );
}

function Proof({ detail }: { detail: ShipmentDetail }) {
  const { me, toast } = useApp();
  const { shipment: s, events, integrity, pod, fingerprint } = detail;
  const ok = isUnaltered(integrity);

  return (
    <div className="space-y-5">
      <Card className={`p-5 sm:p-6 !border-2 ${ok ? "!border-[#256B45]/35" : "!border-[#A4232E]/50"}`}>
        <div className="flex flex-wrap items-center gap-4">
          <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${ok ? "bg-[#E7F3EC] text-[#256B45]" : "bg-[#FBE8EA] text-[#A4232E]"}`}>{ok ? <ShieldCheck size={28} /> : <ShieldAlert size={28} />}</div>
          <div className="flex-1 min-w-[220px]">
            <div className="font-display font-bold text-[19px]">{ok ? "Record verified" : "Record has been altered"}</div>
            <div className="text-[12px] text-[#81736D]">{ok ? `All ${events.length} history entries match their seals${integrity.podIntact ? ", and the proof of delivery is unchanged" : ""}.`
              : !integrity.intact ? `The history stops matching at entry ${integrity.brokenAt}.`
              : !integrity.statusIntact ? "The parcel's status doesn't match its history: an entry was removed or the status was edited."
              : "The proof of delivery no longer matches what was sealed at delivery time."}</div>
            <div className="text-[10px] mono text-[#81736D] break-all mt-1">Fingerprint {fingerprint}</div>
          </div>
          <div className="flex gap-2 flex-wrap">
            <button className={btnPrimary} onClick={() => downloadCertificate(detail, me.company)}><FileText size={15} /> Certificate PDF</button>
            <button className={btnGhost} onClick={() => navigator.clipboard.writeText(trackingLink(s.trackingId)).then(() => toast("Public verification link copied"))}><Link2 size={15} /> Copy public link</button>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3 mt-4 pt-4 border-t border-[#E8DED0] text-[12px]"><span className="mono font-bold text-[#641E2B]">{s.trackingId}</span><Badge status={s.status} /><span className="text-[#81736D]">{s.senderCity} → {s.receiverCity} · {s.receiverName}</span></div>
      </Card>

      <div className="grid lg:grid-cols-[1.3fr_1fr] gap-5 items-start">
        <Card className="p-5 sm:p-6">
          <h3 className="font-display font-bold text-[16px] mb-4">Sealed history</h3>
          <ol className="space-y-3">
            {events.map((e) => (
              <li key={e.id} className={`rounded-xl border p-3 ${integrity.brokenAt === e.seq ? "border-[#A4232E] bg-[#FBE8EA]" : "border-[#E8DED0] bg-[#F8F3E9]/60"}`}>
                <div className="flex justify-between gap-3 text-[13px] font-semibold"><span>{e.seq}. {e.message}</span></div>
                <div className="text-[11px] text-[#81736D] mt-0.5">{[formatDateTime(e.occurredAt), e.location, e.actorName].filter(Boolean).join(" · ")}</div>
                <div className="mono text-[10px] text-[#81736D] break-all mt-1" title="Seal of this entry">{e.hash}</div>
              </li>
            ))}
          </ol>
        </Card>
        <Card className="p-5 sm:p-6">
          <h3 className="font-display font-bold text-[16px] mb-4">Proof of delivery</h3>
          {!pod ? <p className="text-[12px] text-[#81736D]">No proof of delivery yet. It is captured when the parcel is handed over.</p> : (
            <div className="space-y-4">
              <div className="text-[13px]"><div className="font-bold">{pod.recipientName} <span className="font-medium text-[#81736D]">({pod.relationship})</span></div><div className="text-[12px] text-[#81736D]">{formatDateTime(pod.capturedAt)} · recorded by {pod.capturedByName}</div></div>
              <div className="grid grid-cols-2 gap-2">
                {[[KeyRound, "Delivery code", pod.otpVerified], [PenLine, "Signature", !!pod.signature], [Camera, "Photo", !!pod.photo], [MapPin, "GPS", pod.latitude !== null]].map(([Icon, label, has]) => {
                  const I = Icon as typeof KeyRound;
                  return <div key={label as string} className={`rounded-xl px-3 py-2 text-[12px] font-bold flex items-center gap-2 ${has ? "bg-[#E7F3EC] text-[#256B45]" : "bg-[#F3ECE0] text-[#81736D]"}`}><I size={14} />{label as string}: {has ? "yes" : "no"}</div>;
                })}
              </div>
              {pod.codCollectedPaise > 0 && <div className="text-[12px] font-bold text-[#9E5E16]">Cash collected: {formatINR(pod.codCollectedPaise)}</div>}
              {/* eslint-disable @next/next/no-img-element -- stored data URLs */}
              {pod.signature && <img src={pod.signature} alt="Recipient signature" className="w-full max-w-[320px] bg-white border border-[#E8DED0] rounded-xl" />}
              {pod.photo && <img src={pod.photo} alt="Delivery" className="w-full rounded-xl border border-[#E8DED0]" />}
              {/* eslint-enable @next/next/no-img-element */}
              {pod.latitude !== null && pod.longitude !== null && (
                <a className="text-[12px] font-bold text-[#641E2B] inline-flex items-center gap-1" target="_blank" rel="noreferrer" href={`https://www.openstreetmap.org/?mlat=${pod.latitude}&mlon=${pod.longitude}#map=17/${pod.latitude}/${pod.longitude}`}>
                  <MapPin size={13} /> {pod.latitude.toFixed(5)}, {pod.longitude.toFixed(5)}{pod.accuracy ? ` (±${Math.round(pod.accuracy)} m)` : ""}
                </a>
              )}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
