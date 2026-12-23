"use client";
import { useState } from "react";
import { Truck, Sparkles, CheckCircle2, AlertTriangle, ShieldCheck, Gauge, RefreshCw, ChevronRight } from "lucide-react";
import { api, useApi } from "@/lib/api-client";
import { formatDate } from "@/lib/data";
import { useApp } from "./app-context";
import { ShipmentDrawer } from "./shipment-drawer";
import { Badge, btnGhost, btnPrimary, Card, Empty, ErrorNote, PageHead, Spinner } from "./ui";

type Plan = {
  assignments: { shipmentId: string; trackingId: string; service: string; leg: string; city: string; kg: number; driverId: string; driverName: string; reasons: string[] }[];
  unplaced: { shipmentId: string; trackingId: string; city: string; reason: string }[];
  drivers: { id: string; name: string; vehicleType: string; city: string | null; capacityKg: number; maxStops: number; current: { stops: number; kg: number }; planned: { stops: number; kg: number } }[];
};

export function SmartDispatchAutopilot() {
  const { go, toast } = useApp();
  const { data: plan, error, loading, reload } = useApi<Plan>("/api/dispatch/plan");
  const [excluded, setExcluded] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const chosen = plan?.assignments.filter((a) => !excluded.has(a.shipmentId)) ?? [];

  const toggle = (id: string) => setExcluded((current) => {
    const next = new Set(current);
    if (!next.delete(id)) next.add(id);
    return next;
  });
  const apply = async () => {
    setBusy(true);
    try {
      const r = await api<{ assigned: number }>("/api/dispatch/assign", { body: { assignments: chosen.map(({ shipmentId, driverId }) => ({ shipmentId, driverId })) } });
      toast(`${r.assigned} parcel${r.assigned === 1 ? "" : "s"} assigned`);
      setExcluded(new Set());
      reload();
    } catch (e) {
      toast((e as Error).message, "error");
    }
    setBusy(false);
  };

  return (
    <div className="anim-in">
      <PageHead title="Smart Dispatch Autopilot" sub="Suggests a driver for every waiting parcel. Nothing changes until you apply it."
        actions={<><button className={btnGhost} onClick={reload} disabled={loading}><RefreshCw size={15} className={loading ? "animate-spin" : ""} /> Recalculate</button><button className={btnPrimary} disabled={!chosen.length || busy} onClick={apply}><CheckCircle2 size={15} /> Apply {chosen.length} assignment{chosen.length === 1 ? "" : "s"}</button></>} />
      <Card className="p-4 mb-5 flex gap-3 items-start bg-[#F6ECEE]/50">
        <Sparkles size={18} className="text-[#641E2B] shrink-0 mt-0.5" />
        <p className="text-[12px] text-[#302421]">The plan follows fixed rules: a driver must be on duty, work near the stop and have spare stops and weight. Drivers based at the parcel&apos;s hub or city rank first, busier drivers rank lower, and Priority parcels are placed first. It uses city and PIN code positions, not live traffic.</p>
      </Card>
      <ErrorNote className="mb-4" message={error} onRetry={reload} />
      {!plan ? !error && <Spinner label="Building the plan…" /> : !plan.assignments.length && !plan.unplaced.length ? (
        <Card><Empty icon={Truck} title="Nothing is waiting for a driver" text="New and failed parcels without a driver show up here." action={<button className={btnGhost} onClick={() => go("book")}>Book a shipment</button>} /></Card>
      ) : (
        <div className="grid lg:grid-cols-[1fr_320px] gap-5 items-start">
          <div className="space-y-5">
            <Card className="overflow-hidden">
              <h3 className="font-display font-bold text-[16px] px-5 py-4 border-b border-[#E8DED0] bg-[#F8F3E9]/50">Suggested assignments ({plan.assignments.length})</h3>
              <div className="divide-y divide-[#E8DED0]/60">
                {!plan.assignments.length && <p className="p-5 text-[12px] text-[#81736D]">No waiting parcel could be placed.</p>}
                {plan.assignments.map((a) => (
                  <label key={a.shipmentId} className="flex gap-3 p-4 cursor-pointer hover:bg-[#F8F3E9]/55">
                    <input type="checkbox" className="mt-1 w-4 h-4 accent-[#641E2B]" checked={!excluded.has(a.shipmentId)} onChange={() => toggle(a.shipmentId)} />
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-[13px]"><button type="button" onClick={(e) => { e.preventDefault(); setSelected(a.shipmentId); }} className="mono font-bold text-[#641E2B] cursor-pointer">{a.trackingId}</button><ChevronRight size={13} className="text-[#81736D]" /><span className="font-bold">{a.driverName}</span></div>
                      <div className="text-[11px] text-[#81736D] mt-0.5">{a.leg} in {a.city} · {a.kg} kg · {a.service}</div>
                      <div className="flex flex-wrap gap-1.5 mt-2">{a.reasons.map((r) => <span key={r} className="text-[10px] font-bold bg-[#E7F3EC] text-[#256B45] rounded-full px-2 py-0.5">{r}</span>)}</div>
                    </div>
                  </label>
                ))}
              </div>
            </Card>
            {plan.unplaced.length > 0 && (
              <Card className="overflow-hidden">
                <h3 className="font-display font-bold text-[16px] px-5 py-4 border-b border-[#E8DED0] bg-[#FBF0DD]/60 flex items-center gap-2"><AlertTriangle size={16} className="text-[#A46214]" /> Needs a manual decision ({plan.unplaced.length})</h3>
                <div className="divide-y divide-[#E8DED0]/60">
                  {plan.unplaced.map((u) => (
                    <button key={u.shipmentId} onClick={() => setSelected(u.shipmentId)} className="w-full text-left flex justify-between gap-3 p-4 text-[12px] hover:bg-[#F8F3E9]/55 cursor-pointer"><span><span className="mono font-bold text-[#641E2B]">{u.trackingId}</span> · {u.city}</span><span className="text-[#81736D] text-right">{u.reason}</span></button>
                  ))}
                </div>
              </Card>
            )}
          </div>
          <Card className="p-5">
            <h3 className="font-display font-bold text-[16px] mb-3">Driver capacity after plan</h3>
            {!plan.drivers.length && <p className="text-[12px] text-[#81736D]">No drivers are on duty. <button className="font-bold text-[#641E2B] cursor-pointer" onClick={() => go("drivers")}>Add drivers</button></p>}
            <div className="space-y-4">
              {plan.drivers.map((d) => (
                <div key={d.id}>
                  <div className="flex justify-between text-[12px] gap-2"><span className="font-bold truncate">{d.name}</span><span className="text-[#81736D] whitespace-nowrap">{d.planned.stops}/{d.maxStops} stops</span></div>
                  <div className="h-2 bg-[#F3ECE0] rounded-full overflow-hidden mt-1 flex">
                    <div className="h-full bg-[#641E2B]" style={{ width: `${Math.min(100, (d.current.kg / d.capacityKg) * 100)}%` }} />
                    <div className="h-full bg-[#B8757D]" style={{ width: `${Math.min(100, ((d.planned.kg - d.current.kg) / d.capacityKg) * 100)}%` }} />
                  </div>
                  <div className="text-[10px] text-[#81736D] mt-0.5">{d.planned.kg} of {d.capacityKg} kg · {d.city ?? d.vehicleType}</div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}
      {selected && <ShipmentDrawer id={selected} onClose={() => setSelected(null)} onChanged={reload} />}
    </div>
  );
}

type Readiness = {
  id: string; trackingId: string; status: string; service: string; from: string; to: string; expected: string; score: number;
  checks: { label: string; ok: boolean; fix: string }[];
};

export function ReadinessEngine() {
  const { data, error, reload } = useApi<Readiness[]>("/api/readiness", { refreshMs: 60_000 });
  const [filter, setFilter] = useState<"all" | "attention" | "ready">("all");
  const [selected, setSelected] = useState<string | null>(null);
  const ready = data?.filter((r) => r.score === 100).length ?? 0;
  const rows = data?.filter((r) => filter === "all" || (filter === "ready") === (r.score === 100)) ?? [];

  return (
    <div className="anim-in">
      <PageHead title="Delivery Readiness" sub="A checklist for every parcel that hasn't gone out yet" />
      <div className="grid grid-cols-3 gap-3.5 mb-5">
        {([["all", "Waiting parcels", data?.length, "#641E2B"], ["ready", "Ready to go", ready, "#256B45"], ["attention", "Need attention", data ? data.length - ready : undefined, "#A46214"]] as const).map(([key, label, v, color]) => (
          <button key={key} onClick={() => setFilter(key)} className="text-left cursor-pointer"><Card className={`p-4 h-full ${filter === key ? "!border-[#641E2B]" : ""}`}><div className="text-[11px] font-bold text-[#81736D] uppercase tracking-wider">{label}</div><div className="font-display text-[24px] font-bold mt-1" style={{ color }}>{data ? v : "…"}</div></Card></button>
        ))}
      </div>
      <ErrorNote className="mb-4" message={error} onRetry={reload} />
      {!data ? !error && <Spinner /> : !rows.length ? <Card><Empty icon={Gauge} title={data.length ? "Nothing in this group" : "No parcels are waiting"} /></Card> : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {rows.map((r) => {
            const color = r.score === 100 ? "#256B45" : r.score >= 70 ? "#A46214" : "#A4232E";
            const problems = r.checks.filter((c) => !c.ok);
            return (
              <Card key={r.id} className="p-5 hover:border-[#B8757D]/60 transition">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0"><span className="mono text-[12px] font-bold text-[#641E2B]">{r.trackingId}</span><div className="text-[12px] font-semibold mt-0.5">{r.from} → {r.to}</div><div className="text-[11px] text-[#81736D]">{r.service} · due {formatDate(r.expected)}</div></div>
                  <div className="text-right shrink-0"><div className="font-display text-[22px] font-bold leading-none" style={{ color }}>{r.score}%</div><div className="mt-1.5"><Badge status={r.status} /></div></div>
                </div>
                <div className="h-1.5 bg-[#F3ECE0] rounded-full overflow-hidden mt-3"><div className="h-full rounded-full" style={{ width: `${r.score}%`, background: color }} /></div>
                <ul className="mt-3 space-y-1.5">
                  {problems.length ? problems.map((c) => <li key={c.label} className="flex gap-2 text-[12px]"><AlertTriangle size={13} className="text-[#A46214] shrink-0 mt-0.5" /><span><span className="font-semibold">{c.label}:</span> <span className="text-[#81736D]">{c.fix}</span></span></li>)
                    : <li className="flex gap-2 text-[12px] font-semibold text-[#256B45]"><ShieldCheck size={14} /> All {r.checks.length} checks passed</li>}
                </ul>
                <button className="mt-3 text-[12px] font-bold text-[#641E2B] cursor-pointer" onClick={() => setSelected(r.id)}>Open shipment →</button>
              </Card>
            );
          })}
        </div>
      )}
      {selected && <ShipmentDrawer id={selected} onClose={() => setSelected(null)} onChanged={reload} />}
    </div>
  );
}
