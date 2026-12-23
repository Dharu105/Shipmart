"use client";
import { useState } from "react";
import { MapPin, Phone, Package, CheckCircle2, Share2, Copy, Printer, Truck, RefreshCw, ShieldCheck } from "lucide-react";
import { api, useApi } from "@/lib/api-client";
import { PROGRESS, formatDate, formatDateTime, statusColor, timeAgo, type Status } from "@/lib/data";
import { isUnaltered, type Driver, type ShipmentDetail, type ShipmentList } from "@/lib/types";
import { useApp } from "./app-context";
import { RefSearch, useShipmentByRef } from "./lookup";
import { journeyPoints, RouteMap } from "./route-map";
import { printLabel } from "./shipping-label";
import { ShipmentDrawer, trackingLink } from "./shipment-drawer";
import { Badge, btnGhost, Card, Empty, ErrorNote, PageHead, Spinner } from "./ui";

export const STAGES: Status[] = ["Booked", "Picked Up", "At Hub", "In Transit", "Out for Delivery", "Delivered"];

export function TrackingView() {
  const { go, param } = useApp();
  const found = useShipmentByRef(param, 30_000);
  const active = useApi<ShipmentList>("/api/shipments?open=1&pageSize=12", { refreshMs: 30_000 });

  return (
    <div className="anim-in">
      <PageHead title="Live Tracking" sub="Enter a tracking ID or courier number to see the journey so far" />
      <RefSearch initial={param} onSearch={(ref) => (ref === param ? found.reload() : go("tracking", ref))} placeholder="Tracking ID, e.g. SS…" action="Track">
        {!!active.data?.items.length && (
          <div className="mt-3.5 flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold text-[#81736D] uppercase tracking-wider">Active:</span>
            {active.data.items.map((s) => (
              <button key={s.id} title={`${s.status} · ${s.senderCity} → ${s.receiverCity}`} onClick={() => go("tracking", s.trackingId)} className={`mono text-[11px] font-bold px-2.5 py-1.5 rounded-lg transition-all cursor-pointer ${param.toUpperCase() === s.trackingId ? "bg-[#49131F] text-[#F8F3E9] shadow-sm" : "bg-[#F3ECE0] text-[#81736D] hover:bg-[#EAE0CE] hover:text-[#302421]"}`}>{s.trackingId}</button>
            ))}
          </div>
        )}
      </RefSearch>
      <ErrorNote className="mb-4" message={found.error} onRetry={found.reload} />
      {found.loading && <Spinner />}
      {found.notFound && <Card><Empty icon={Package} title={`No shipment found for “${param}”`} text="Check the number. Only your company's shipments appear here." /></Card>}
      {!param && <Card><Empty icon={MapPin} title="Track any shipment" text="See booking, pickup, hub scans, courier updates and delivery in one timeline." /></Card>}
      {found.detail && <Journey detail={found.detail} reload={found.reload} />}
    </div>
  );
}

function Journey({ detail, reload }: { detail: ShipmentDetail; reload: () => void }) {
  const { me, go, toast } = useApp();
  const { shipment: s, events, integrity } = detail;
  const [open, setOpen] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const { data: drivers } = useApi<Driver[]>(s.driverId ? "/api/drivers" : null);
  const driver = drivers?.find((d) => d.id === s.driverId);
  const route = journeyPoints(s, events);
  const reached = STAGES.indexOf(s.status === "Delivery Failed" ? "Out for Delivery" : (s.status as Status));
  const when = (stage: Status) => events.find((e) => e.status === stage)?.occurredAt;
  const last = events[events.length - 1];

  const sync = async () => {
    setSyncing(true);
    try {
      const r = await api<{ added: number }>(`/api/shipments/${s.id}/courier`, { method: "POST" });
      toast(r.added ? `${r.added} new update${r.added > 1 ? "s" : ""} from ${s.courierName}` : "No new updates from the courier yet");
      reload();
    } catch (e) {
      toast((e as Error).message, "error");
    }
    setSyncing(false);
  };

  return (
    <div className="grid lg:grid-cols-3 gap-5 items-start">
      <div className="lg:col-span-2 space-y-5">
        <Card className="p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 flex-wrap"><span className="mono text-[15px] font-bold text-[#641E2B]">{s.trackingId}</span><Badge status={s.status} /><span className="text-[11px] font-bold bg-[#F3ECE0] text-[#302421] px-2.5 py-1 rounded-full">{s.service}</span></div>
              <div className="font-display font-bold text-[18px] text-[#302421] mt-2">{s.senderCity} <span className="text-[#B8757D]">→</span> {s.receiverCity}</div>
              <div className="text-[12px] text-[#81736D] mt-0.5">{s.senderName} → {s.receiverName} · Booked {formatDate(s.createdAt)}</div>
            </div>
            <div className="text-right">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#81736D]">{s.deliveredAt ? "Delivered" : "Expected"}</div>
              <div className="font-display text-[20px] font-bold text-[#641E2B] leading-none mt-1">{formatDate(s.deliveredAt ?? s.expectedDeliveryDate)}</div>
              <div className="text-[11px] font-bold text-[#81736D] mt-1">Updated {timeAgo(last?.occurredAt ?? s.updatedAt)}</div>
            </div>
          </div>
          <div className="mt-4 h-2.5 bg-[#F3ECE0] rounded-full overflow-hidden"><div className="h-full rounded-full transition-all duration-700" style={{ width: `${PROGRESS[s.status as Status]}%`, background: statusColor(s.status) }} /></div>
          <div className="flex gap-2 mt-4 flex-wrap">
            <button className={btnGhost + " !py-2"} onClick={() => setOpen(true)}><Package size={14} /> Open shipment</button>
            <button className={btnGhost + " !py-2"} onClick={() => navigator.clipboard.writeText(s.trackingId).then(() => toast("Tracking ID copied"))}><Copy size={14} /> Copy ID</button>
            <button className={btnGhost + " !py-2"} onClick={() => navigator.clipboard.writeText(trackingLink(s.trackingId)).then(() => toast("Public tracking link copied"))}><Share2 size={14} /> Copy tracking link</button>
            <button className={btnGhost + " !py-2"} onClick={() => { if (!printLabel(s, me.company.name)) toast("Allow pop-ups to print the label", "error"); }}><Printer size={14} /> Print label</button>
            <button className={btnGhost + " !py-2"} onClick={() => go("trustproof", s.trackingId)}><ShieldCheck size={14} /> TrustProof</button>
          </div>
        </Card>
        <Card className="overflow-hidden"><RouteMap points={route.points} current={route.current} moving={s.status === "In Transit" || s.status === "Out for Delivery"} /></Card>
        <Card className="p-5 sm:p-6">
          <h3 className="font-display font-bold text-[16px] mb-4">Scan history</h3>
          <ol className="space-y-3 border-l-2 border-[#E8DED0] ml-1.5 pl-4">
            {[...events].reverse().map((e) => (
              <li key={e.id} className="relative">
                <span className="absolute -left-[23px] top-1 w-2.5 h-2.5 rounded-full" style={{ background: statusColor(e.status ?? "") }} />
                <div className="text-[13px] font-semibold text-[#302421]">{e.message}</div>
                <div className="text-[11px] text-[#81736D]">{[formatDateTime(e.occurredAt), e.location, e.source === "courier" ? `${s.courierName ?? "Courier"} feed` : e.actorName].filter(Boolean).join(" · ")}</div>
              </li>
            ))}
          </ol>
        </Card>
      </div>

      <div className="space-y-5">
        <Card className="p-5">
          <h3 className="font-display font-bold text-[16px] mb-4">Stages</h3>
          {reached < 0 ? <Badge status={s.status} /> : (
            <ol className="space-y-3.5">
              {STAGES.map((stage, i) => {
                const done = i <= reached;
                const at = when(stage);
                return (
                  <li key={stage} className="flex gap-3 items-center">
                    <span className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-[11px] font-bold ${done ? "bg-[#641E2B] text-[#FFFDF8]" : "bg-[#F3ECE0] text-[#81736D]"}`}>{done ? <CheckCircle2 size={14} /> : i + 1}</span>
                    <div><div className={`text-[13px] font-bold ${done ? "text-[#302421]" : "text-[#81736D]"}`}>{stage}</div>{at && <div className="text-[11px] text-[#81736D]">{formatDateTime(at)}</div>}</div>
                  </li>
                );
              })}
            </ol>
          )}
        </Card>
        {s.driverId && (
          <Card className="p-5">
            <h3 className="font-display font-bold text-[16px] mb-3 flex items-center gap-2"><Truck size={16} className="text-[#641E2B]" /> Driver</h3>
            <div className="text-[13px] font-bold">{s.driverName}</div>
            {driver && <><div className="text-[12px] text-[#81736D]">{driver.vehicleType} · {driver.vehicleNumber}</div><a href={`tel:+91${driver.phone}`} className={btnGhost + " !py-2 mt-3"}><Phone size={14} /> Call {driver.phone}</a></>}
          </Card>
        )}
        {s.courierTrackingNumber && (
          <Card className="p-5">
            <h3 className="font-display font-bold text-[16px] mb-1">{s.courierName ?? "Courier"}</h3>
            <div className="mono text-[13px] font-bold text-[#641E2B] break-all">{s.courierTrackingNumber}</div>
            <p className="text-[11px] text-[#81736D] mt-1">{!me.integrations.courier ? "Add a Ship24 key on the server to pull this courier's updates." : s.courierSyncedAt ? `Last checked ${formatDateTime(s.courierSyncedAt)}` : "Not checked yet"}</p>
            {me.integrations.courier && <button className={btnGhost + " !py-2 mt-3"} onClick={sync} disabled={syncing}><RefreshCw size={14} className={syncing ? "animate-spin" : ""} /> {syncing ? "Checking…" : "Get updates"}</button>}
          </Card>
        )}
        <Card className={`p-4 text-[12px] font-semibold flex gap-2 ${isUnaltered(integrity) ? "text-[#256B45]" : "text-[#A4232E]"}`}>
          <ShieldCheck size={16} className="shrink-0" />{isUnaltered(integrity) ? "History verified: no entry has been changed." : "Warning: this record was altered outside the app."}
        </Card>
      </div>
      {open && <ShipmentDrawer id={s.id} onClose={() => setOpen(false)} onChanged={reload} />}
    </div>
  );
}
