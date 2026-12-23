"use client";
import { useState } from "react";
import { Truck, Phone, Sparkles, Package } from "lucide-react";
import { api, useApi } from "@/lib/api-client";
import type { Driver, ShipmentList } from "@/lib/types";
import { useApp } from "./app-context";
import { ShipmentDrawer } from "./shipment-drawer";
import { Badge, btnGhost, btnPrimary, Card, Empty, ErrorNote, inputCls, PageHead, Spinner } from "./ui";

export function DispatchView() {
  const { go, toast } = useApp();
  const parcels = useApi<ShipmentList>("/api/shipments?open=1&sort=oldest&pageSize=500", { refreshMs: 30_000 });
  const fleet = useApi<Driver[]>("/api/drivers", { refreshMs: 30_000 });
  const [choice, setChoice] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);

  const open = parcels.data?.items ?? [];
  const drivers = fleet.data ?? [];
  const pending = open.filter((s) => !s.driverId);
  const active = drivers.filter((d) => d.load.stops > 0);
  const load = drivers.length ? Math.round((drivers.reduce((a, d) => a + Math.min(1, d.load.kg / d.capacityKg), 0) / drivers.length) * 100) : 0;
  const reload = () => { parcels.reload(); fleet.reload(); };

  const assign = async (shipmentId: string) => {
    setBusy(shipmentId);
    try {
      await api("/api/dispatch/assign", { body: { assignments: [{ shipmentId, driverId: choice[shipmentId] }] } });
      toast("Parcel assigned");
      reload();
    } catch (e) {
      toast((e as Error).message, "error");
    }
    setBusy(null);
  };

  return (
    <div className="anim-in">
      <PageHead title="Dispatch Management" sub="Assign drivers and watch their open parcels"
        actions={<><button className={btnGhost} onClick={() => go("drivers")}><Truck size={15} /> Manage drivers</button><button className={btnPrimary} onClick={() => go("autopilot")}><Sparkles size={15} /> Auto-plan</button></>} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 mb-5">
        {[{ l: "Awaiting Assignment", v: pending.length, c: "#A46214" }, { l: "Drivers With Parcels", v: active.length, c: "#641E2B" }, { l: "Available Drivers", v: drivers.filter((d) => d.status === "Available").length, c: "#256B45" }, { l: "Avg Load", v: `${load}%`, c: "#7B2838" }].map((c) => (
          <Card key={c.l} className="p-4"><div className="text-[11px] font-bold text-[#81736D] uppercase tracking-wider">{c.l}</div><div className="font-display text-[24px] font-bold mt-1" style={{ color: c.c }}>{parcels.data && fleet.data ? c.v : "…"}</div></Card>
        ))}
      </div>
      <ErrorNote className="mb-4" message={parcels.error || fleet.error} onRetry={reload} />
      <div className="grid lg:grid-cols-2 gap-5 items-start">
        <Card className="overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E8DED0] flex justify-between items-center bg-[#F8F3E9]/50"><h3 className="font-display font-bold text-[16px] text-[#302421]">Unassigned Shipments</h3><span className="text-[11px] font-bold bg-[#FBF0DD] text-[#9E5E16] px-2.5 py-1 rounded-full">{pending.length} PENDING</span></div>
          <div className="divide-y divide-[#E8DED0]/60">
            {!parcels.data ? <Spinner /> : !pending.length ? <Empty icon={Package} title="All shipments assigned" /> : pending.map((s) => (
              <div key={s.id} className="p-4 hover:bg-[#F8F3E9]/55 transition-colors">
                <div className="flex items-start justify-between gap-3">
                  <button className="min-w-0 text-left cursor-pointer" onClick={() => setSelected(s.id)}>
                    <span className="mono text-[12px] font-bold text-[#641E2B]">{s.trackingId}</span>
                    <div className="text-[13px] font-bold text-[#302421] mt-0.5 truncate">{s.senderName} → {s.receiverName}</div>
                    <div className="text-[11px] text-[#81736D] mt-0.5">{s.senderCity} → {s.receiverCity} · {s.chargeableWeight} kg · {s.service}</div>
                  </button>
                  <Badge status={s.status} />
                </div>
                <div className="flex gap-2 mt-3">
                  <select aria-label={`Driver for ${s.trackingId}`} value={choice[s.id] ?? ""} onChange={(e) => setChoice({ ...choice, [s.id]: e.target.value })} className={inputCls + " !py-2 flex-1"}>
                    <option value="">Select driver…</option>
                    {drivers.map((d) => <option key={d.id} value={d.id}>{d.name} · {d.city || d.hubCity || d.vehicleType} · {d.load.stops}/{d.maxStops} stops{d.status === "Off Duty" ? " (off duty)" : ""}</option>)}
                  </select>
                  <button disabled={!choice[s.id] || busy === s.id} onClick={() => assign(s.id)} className="px-3.5 py-2 rounded-xl bg-[#49131F] text-[#F8F3E9] text-[12px] font-semibold disabled:opacity-40 hover:bg-[#641E2B] transition shrink-0 cursor-pointer">Assign</button>
                </div>
              </div>
            ))}
          </div>
        </Card>
        <Card className="overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E8DED0] bg-[#F8F3E9]/50"><h3 className="font-display font-bold text-[16px] text-[#302421]">Driver Rounds</h3></div>
          <div className="divide-y divide-[#E8DED0]/60">
            {!fleet.data ? <Spinner /> : !drivers.length ? <Empty icon={Truck} title="No drivers yet" action={<button className={btnPrimary} onClick={() => go("drivers")}>Add a driver</button>} />
              : !active.length ? <Empty icon={Truck} title="No parcels out with drivers" /> : active.map((d) => (
                <div key={d.id} className="p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-full bg-[#F4E7E9] text-[#641E2B] flex items-center justify-center shrink-0"><Truck size={16} /></div>
                      <div className="min-w-0"><div className="text-[13px] font-bold text-[#302421] truncate">{d.name}</div><div className="text-[11px] text-[#81736D] truncate">{d.vehicleType} · {d.vehicleNumber}</div></div>
                    </div>
                    <a href={`tel:+91${d.phone}`} className={btnGhost + " !py-1.5 !text-[12px]"}><Phone size={12} /> Call</a>
                  </div>
                  <div className="mt-3 flex items-center gap-2"><div className="flex-1 h-1.5 bg-[#F3ECE0] rounded-full overflow-hidden"><div className="h-full bg-[#641E2B] rounded-full" style={{ width: `${Math.min(100, (d.load.kg / d.capacityKg) * 100)}%` }} /></div><span className="text-[11px] font-bold text-[#81736D] whitespace-nowrap">{d.load.kg}/{d.capacityKg} kg · {d.load.stops} stops</span></div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {open.filter((s) => s.driverId === d.id).map((s) => (
                      <button key={s.id} onClick={() => setSelected(s.id)} title={`${s.status} · ${s.receiverCity}`} className="mono text-[11px] font-bold text-[#641E2B] bg-[#F8F3E9] border border-[#E8DED0] rounded-lg px-2 py-1 hover:border-[#B8757D] cursor-pointer">{s.trackingId}</button>
                    ))}
                  </div>
                </div>
              ))}
          </div>
        </Card>
      </div>
      {selected && <ShipmentDrawer id={selected} onClose={() => setSelected(null)} onChanged={reload} />}
    </div>
  );
}
