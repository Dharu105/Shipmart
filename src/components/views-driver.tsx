"use client";
import { useState } from "react";
import { Phone, Mail, MapPin, Navigation, Package, CheckCircle2, AlertTriangle, IndianRupee, Truck, Boxes, Smartphone, RefreshCw } from "lucide-react";
import { api, useApi } from "@/lib/api-client";
import { NEXT_STATUSES, formatDateTime, formatINR, initials, type Status } from "@/lib/data";
import type { Driver, Shipment } from "@/lib/types";
import { useApp } from "./app-context";
import { PodForm } from "./pod-form";
import { ExceptionForm } from "./shipment-drawer";
import { Badge, btnDanger, btnGhost, btnPrimary, Card, Empty, ErrorNote, inputCls, Modal, PageHead, Spinner } from "./ui";

type Portal = {
  driver: (Omit<Driver, "hubName" | "hubCity" | "load" | "delivered" | "failed" | "onTimePct">) | null;
  drivers: { id: string; name: string }[];
  stops: Shipment[];
  doneToday: Shipment[];
};
const DRIVER_STEPS: Status[] = ["Picked Up", "In Transit", "Out for Delivery", "Delivery Failed"];
const STEP_LABEL: Partial<Record<Status, string>> = { "Picked Up": "Picked up", "In Transit": "Start transit", "Out for Delivery": "Out for delivery", "Delivery Failed": "Couldn't deliver" };

const stopOf = (s: Shipment) => s.status === "Booked"
  ? { kind: "Pickup", name: s.senderName, phone: s.senderPhone, address: s.senderAddress, city: s.senderCity, state: s.senderState, pin: s.senderPincode }
  : { kind: "Delivery", name: s.receiverName, phone: s.receiverPhone, address: s.receiverAddress, city: s.receiverCity, state: s.receiverState, pin: s.receiverPincode };

export function DriverPortal() {
  const { me, go } = useApp();
  const [driverId, setDriverId] = useState("");
  const { data, error, loading, reload } = useApi<Portal>(`/api/portal${driverId ? `?driverId=${driverId}` : ""}`, { refreshMs: 30_000, keepPrevious: true });
  const office = me.role !== "driver";
  const d = data?.driver;
  const stops = data?.stops ?? [];
  const done = data?.doneToday ?? [];
  const cod = done.reduce((a, s) => a + s.codAmountPaise, 0);

  return (
    <div className="anim-in max-w-5xl mx-auto">
      <PageHead title="Driver Portal" sub={office ? "See and update a driver's round as they see it" : "Your pickups and deliveries, in route order"}
        actions={<>
          {office && !!data?.drivers.length && <select aria-label="Driver" className={inputCls + " !w-auto"} value={driverId || d?.id || ""} onChange={(e) => setDriverId(e.target.value)}>{data.drivers.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>}
          <button className={btnGhost} onClick={reload}><RefreshCw size={15} className={loading ? "animate-spin" : ""} /> Refresh</button>
        </>} />
      <ErrorNote className="mb-4" message={error} onRetry={reload} />
      {!data ? !error && <Spinner /> : !d ? (
        <Card><Empty icon={Smartphone} title={office ? "No drivers yet" : "Your login isn't linked to a driver profile"}
          text={office ? "Add drivers to see their rounds here." : `Ask your manager to add ${me.user.email} to your driver record.`}
          action={office && <button className={btnPrimary} onClick={() => go("drivers")}>Add a driver</button>} /></Card>
      ) : (
        <div className="grid lg:grid-cols-3 gap-5 items-start">
          <div className="space-y-4">
            <Card className="overflow-hidden">
              <div className="bg-gradient-to-br from-[#49131F] via-[#591725] to-[#641E2B] p-5 text-[#F8F3E9]">
                <div className="flex items-center gap-3">
                  <div className="w-14 h-14 rounded-2xl bg-[#641E2B] border border-[#B8757D]/45 flex items-center justify-center text-[17px] font-bold text-[#FFFDF8]">{initials(d.name)}</div>
                  <div className="min-w-0"><div className="font-display font-bold text-[17px] text-[#FFFDF8] truncate">{d.name}</div><div className="text-[11px] text-[#E6D6D0]/85">{d.vehicleType} · {d.vehicleNumber}</div></div>
                </div>
                <div className="grid grid-cols-3 gap-2 mt-4 text-center">
                  {[[stops.length, "To do"], [done.length, "Done today"], [formatINR(cod), "Cash today"]].map(([v, l]) => (
                    <div key={l} className="bg-[#360C15]/55 border border-[#B8757D]/25 rounded-xl py-2"><div className="font-bold text-[14px]">{v}</div><div className="text-[8px] font-bold uppercase text-[#E6D6D0]/80">{l}</div></div>
                  ))}
                </div>
              </div>
              <div className="p-4 space-y-2.5 text-[12px]">
                <div className="flex justify-between gap-3"><span className="text-[#81736D] flex items-center gap-1.5"><Phone size={12} />Phone</span><span className="font-bold">{d.phone}</span></div>
                {d.email && <div className="flex justify-between gap-3"><span className="text-[#81736D] flex items-center gap-1.5"><Mail size={12} />Email</span><span className="font-bold truncate">{d.email}</span></div>}
                {d.city && <div className="flex justify-between gap-3"><span className="text-[#81736D] flex items-center gap-1.5"><MapPin size={12} />Base</span><span className="font-bold">{d.city}</span></div>}
                <div className="flex justify-between gap-3"><span className="text-[#81736D] flex items-center gap-1.5"><Boxes size={12} />Capacity</span><span className="font-bold">{d.capacityKg} kg · {d.maxStops} stops</span></div>
              </div>
            </Card>
            {stops.length > 0 && (
              <Card className="p-4">
                <h3 className="font-display font-bold text-[14px] text-[#302421] mb-2.5 flex items-center gap-1.5"><Navigation size={14} className="text-[#641E2B]" /> Route order</h3>
                <div>
                  {stops.map((s, i) => {
                    const stop = stopOf(s);
                    return (
                      <a key={s.id} href={`#stop-${s.id}`} onClick={(e) => { e.preventDefault(); document.getElementById(`stop-${s.id}`)?.scrollIntoView({ behavior: "smooth", block: "center" }); }} className="flex gap-3">
                        <div className="flex flex-col items-center"><div className="w-6 h-6 rounded-full flex items-center justify-center shrink-0 bg-[#F4E7E9] text-[#641E2B] text-[10px] font-bold">{i + 1}</div>{i < stops.length - 1 && <div className="w-px flex-1 bg-[#E8DED0]" />}</div>
                        <div className="pb-2 min-w-0"><div className="text-[11px] font-bold text-[#302421] truncate">{stop.city} {stop.pin}</div><div className="text-[10px] text-[#81736D] truncate">{stop.kind} · {stop.name}</div></div>
                      </a>
                    );
                  })}
                </div>
              </Card>
            )}
          </div>

          <div className="lg:col-span-2 space-y-4">
            {!stops.length && <Card><Empty icon={CheckCircle2} title="Nothing left to do" text="New assignments appear here automatically." /></Card>}
            {stops.map((s, i) => <Stop key={s.id} shipment={s} order={i + 1} reload={reload} />)}
            {done.length > 0 && (
              <Card className="p-4">
                <h3 className="font-display font-bold text-[14px] mb-2 flex items-center gap-1.5"><CheckCircle2 size={14} className="text-[#256B45]" /> Delivered today</h3>
                <div className="divide-y divide-[#E8DED0]/60">
                  {done.map((s) => <div key={s.id} className="py-2 flex justify-between gap-3 text-[12px]"><span><span className="mono font-bold text-[#641E2B]">{s.trackingId}</span> · {s.receiverName}, {s.receiverCity}</span><span className="text-[#81736D] whitespace-nowrap">{s.codAmountPaise ? `${formatINR(s.codAmountPaise)} · ` : ""}{formatDateTime(s.deliveredAt)}</span></div>)}
                </div>
              </Card>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function Stop({ shipment: s, order, reload }: { shipment: Shipment; order: number; reload: () => void }) {
  const { toast } = useApp();
  const stop = stopOf(s);
  const [panel, setPanel] = useState<null | "pod" | "failed" | "problem">(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const next = NEXT_STATUSES[s.status as Status] ?? [];

  const run = async (work: () => Promise<unknown>, message: string) => {
    setBusy(true);
    try {
      await work();
      toast(message);
      setPanel(null); setNote("");
      reload();
    } catch (e) {
      toast((e as Error).message, "error");
    }
    setBusy(false);
  };
  const setStatus = (status: Status) => run(() => api(`/api/shipments/${s.id}/status`, { body: { status, note: note || undefined } }), `${s.trackingId}: ${status}`);
  const maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${stop.address}, ${stop.city}, ${stop.state} ${stop.pin}`)}`;

  return (
    <Card className="p-4 sm:p-5 scroll-mt-24">
      <div id={`stop-${s.id}`} className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[10px] font-bold uppercase tracking-widest text-[#81736D] flex items-center gap-1.5">{stop.kind === "Pickup" ? <Package size={12} /> : <Truck size={12} />} Stop {order} · {stop.kind}{stop.kind === "Pickup" ? ` · ${s.pickupWindow}` : ""}</div>
          <div className="font-bold text-[15px] mt-1">{stop.name}</div>
          <div className="text-[12px] text-[#81736D]">{stop.address}, {stop.city}, {stop.state} {stop.pin}</div>
          <div className="text-[11px] text-[#81736D] mt-1"><span className="mono font-bold text-[#641E2B]">{s.trackingId}</span> · {s.description} · {s.numPackages} pkg · {s.chargeableWeight} kg</div>
        </div>
        <Badge status={s.status} />
      </div>
      {s.codAmountPaise > 0 && <div className="mt-3 text-[12px] font-bold text-[#9E5E16] bg-[#FBF0DD] rounded-lg px-3 py-2 inline-flex items-center gap-1.5"><IndianRupee size={13} />Collect {formatINR(s.codAmountPaise)} on delivery</div>}
      <div className="flex flex-wrap gap-2 mt-3">
        <a className={btnGhost + " !py-2"} href={`tel:+91${stop.phone}`}><Phone size={14} /> Call</a>
        <a className={btnGhost + " !py-2"} href={maps} target="_blank" rel="noreferrer"><Navigation size={14} /> Navigate</a>
        {next.filter((n) => DRIVER_STEPS.includes(n)).map((n) => (
          <button key={n} disabled={busy} className={(n === "Delivery Failed" ? btnDanger : btnPrimary) + " !py-2"} onClick={() => (n === "Delivery Failed" ? setPanel("failed") : setStatus(n))}>{STEP_LABEL[n]}</button>
        ))}
        {next.includes("Delivered") && <button className={btnPrimary + " !py-2"} onClick={() => setPanel(panel === "pod" ? null : "pod")}><CheckCircle2 size={14} /> Deliver</button>}
        <button className={btnGhost + " !py-2"} onClick={() => setPanel("problem")}><AlertTriangle size={14} /> Problem</button>
      </div>
      {panel === "failed" && (
        <form className="mt-3 flex gap-2 flex-wrap" onSubmit={(e) => { e.preventDefault(); void setStatus("Delivery Failed"); }}>
          <input className={inputCls + " flex-1 min-w-[200px]"} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Why? e.g. receiver not at home" maxLength={300} required autoFocus />
          <button className={btnDanger} disabled={busy}>Confirm</button>
          <button type="button" className={btnGhost} onClick={() => setPanel(null)}>Back</button>
        </form>
      )}
      {panel === "pod" && <div className="mt-4 border-t border-[#E8DED0] pt-4"><PodForm shipment={s} onDone={() => { setPanel(null); reload(); }} /></div>}
      {panel === "problem" && (
        <Modal title="Report a problem" sub={s.trackingId} onClose={() => setPanel(null)}>
          <ExceptionForm shipmentId={s.id} busy={busy} onCancel={() => setPanel(null)} onSave={(body) => run(() => api("/api/exceptions", { body }), "Reported to the office")} />
        </Modal>
      )}
    </Card>
  );
}
