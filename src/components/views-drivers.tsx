"use client";
import { useState, type FormEvent } from "react";
import { Users, UserPlus, Phone, Pencil, Trash2, Smartphone } from "lucide-react";
import { api, useApi } from "@/lib/api-client";
import { INDIAN_STATES, VEHICLE_TYPES, initials } from "@/lib/data";
import type { Driver, Hub } from "@/lib/types";
import { useApp } from "./app-context";
import { btnGhost, btnPrimary, Card, Empty, ErrorNote, Field, inputCls, Modal, PageHead, Spinner } from "./ui";

const STATUS_STYLE: Record<string, string> = { "On Delivery": "bg-[#F4E7E9] text-[#641E2B]", Available: "bg-[#E7F3EC] text-[#256B45]", "Off Duty": "bg-[#FBF0DD] text-[#9E5E16]" };

export function DriversView() {
  const { isAdmin, toast, go } = useApp();
  const { data, error, reload } = useApi<Driver[]>("/api/drivers", { refreshMs: 45_000 });
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("All");
  const [editing, setEditing] = useState<Driver | "new" | null>(null);
  const list = (data ?? []).filter((d) =>
    (filter === "All" || d.status === filter) && `${d.name} ${d.city} ${d.hubName} ${d.vehicleNumber} ${d.phone}`.toLowerCase().includes(q.toLowerCase()));

  const act = async (work: () => Promise<unknown>, message: string) => {
    try {
      await work();
      toast(message);
      reload();
    } catch (e) {
      toast((e as Error).message, "error");
    }
  };

  return (
    <div className="anim-in">
      <PageHead title="Driver Management" sub={data ? `${data.length} driver${data.length === 1 ? "" : "s"} · ${data.filter((d) => d.status === "On Delivery").length} on delivery` : "Your delivery team"}
        actions={isAdmin && <button className={btnPrimary} onClick={() => setEditing("new")}><UserPlus size={15} /> Add Driver</button>} />
      <ErrorNote className="mb-4" message={error} onRetry={reload} />
      <div className="flex gap-3 mb-5 flex-wrap">
        <div className="relative flex-1 min-w-[220px] max-w-sm"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search driver, city, vehicle or phone…" aria-label="Search drivers" className={inputCls} /></div>
        {["All", "Available", "On Delivery", "Off Duty"].map((f) => <button key={f} onClick={() => setFilter(f)} className={`px-3.5 py-2 rounded-xl border text-[12px] font-bold transition cursor-pointer ${filter === f ? "bg-[#49131F] border-[#49131F] text-[#F8F3E9]" : "bg-[#FFFDF8] border-[#E8DED0] text-[#302421] hover:border-[#641E2B]/50"}`}>{f}</button>)}
      </div>
      {!data ? !error && <Spinner /> : !list.length ? (
        <Card><Empty icon={Users} title={data.length ? "No drivers match" : "No drivers yet"} text={data.length ? undefined : "Add your drivers. Those with an email get an invitation to the Driver Portal."} action={!data.length && isAdmin && <button className={btnPrimary} onClick={() => setEditing("new")}>Add a driver</button>} /></Card>
      ) : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {list.map((d) => (
            <Card key={d.id} className="p-5 hover:border-[#B8757D]/60 hover:shadow-[0_8px_24px_rgba(73,19,31,0.08)] transition-all">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-full flex items-center justify-center text-[#FFFDF8] text-[13px] font-bold bg-gradient-to-br from-[#641E2B] to-[#49131F] shrink-0">{initials(d.name)}</div>
                  <div className="min-w-0"><div className="font-bold text-[14px] text-[#302421] truncate">{d.name}</div><div className="text-[11px] text-[#81736D] font-medium">{d.vehicleType}</div></div>
                </div>
                <span className={`text-[10px] font-bold px-2 py-1 rounded-full whitespace-nowrap ${STATUS_STYLE[d.status]}`}>{d.status.toUpperCase()}</span>
              </div>
              <div className="grid grid-cols-3 gap-2 mt-4 text-center">
                {[[d.delivered, "Delivered"], [d.onTimePct === null ? "—" : `${d.onTimePct}%`, "On-time"], [`${d.load.stops}/${d.maxStops}`, "Stops"]].map(([v, l]) => (
                  <div key={l} className="bg-[#F8F3E9] rounded-xl py-2"><div className="font-bold text-[13px] text-[#302421]">{v}</div><div className="text-[9px] text-[#81736D] font-bold uppercase">{l}</div></div>
                ))}
              </div>
              <div className="mt-3 space-y-1 text-[11px] text-[#81736D] font-medium">
                <div className="flex justify-between gap-2"><span>Vehicle</span><span className="mono font-bold text-[#302421]">{d.vehicleNumber}</span></div>
                <div className="flex justify-between gap-2"><span>Base</span><span className="font-bold text-[#302421] truncate">{d.hubName ?? d.city ?? "—"}</span></div>
                <div className="flex justify-between gap-2"><span>Load</span><span className="font-bold text-[#302421]">{d.load.kg} / {d.capacityKg} kg</span></div>
                <div className="flex justify-between gap-2"><span>App login</span><span className={`font-bold ${d.userId ? "text-[#256B45]" : "text-[#9E5E16]"}`}>{d.userId ? "Linked" : d.email ? "Invited" : "No email"}</span></div>
              </div>
              <div className="flex gap-2 mt-4">
                <a className={btnGhost + " !py-2 !text-[11px] flex-1 justify-center"} href={`tel:+91${d.phone}`}><Phone size={12} /> Call</a>
                <button className={btnGhost + " !py-2 !text-[11px] flex-1 justify-center"} onClick={() => act(() => api(`/api/drivers/${d.id}`, { method: "PATCH", body: { status: d.status === "Off Duty" ? "Available" : "Off Duty" } }), `${d.name} is ${d.status === "Off Duty" ? "back on duty" : "off duty"}`)}>{d.status === "Off Duty" ? "Set on duty" : "Set off duty"}</button>
              </div>
              <div className="flex gap-3 mt-2.5 justify-center text-[11px] font-bold">
                <button className="text-[#641E2B] inline-flex items-center gap-1 cursor-pointer" onClick={() => go("portal")}><Smartphone size={11} /> Portal</button>
                {isAdmin && <button className="text-[#641E2B] inline-flex items-center gap-1 cursor-pointer" onClick={() => setEditing(d)}><Pencil size={11} /> Edit</button>}
                {isAdmin && <button className="text-[#A4232E] inline-flex items-center gap-1 cursor-pointer" onClick={() => { if (confirm(`Remove ${d.name}? Their open parcels become unassigned.`)) void act(() => api(`/api/drivers/${d.id}`, { method: "DELETE" }), `${d.name} removed`); }}><Trash2 size={11} /> Remove</button>}
              </div>
            </Card>
          ))}
        </div>
      )}
      {editing && <DriverForm driver={editing === "new" ? null : editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />}
    </div>
  );
}

function DriverForm({ driver, onClose, onSaved }: { driver: Driver | null; onClose: () => void; onSaved: () => void }) {
  const { toast } = useApp();
  const { data: hubs } = useApi<Hub[]>("/api/hubs");
  const [form, setForm] = useState({
    name: driver?.name ?? "", phone: driver?.phone ?? "", email: driver?.email ?? "", vehicleType: driver?.vehicleType ?? "Two-wheeler",
    vehicleNumber: driver?.vehicleNumber ?? "", capacityKg: String(driver?.capacityKg ?? 20), maxStops: String(driver?.maxStops ?? 25),
    hubId: driver?.hubId ?? "", city: driver?.city ?? "", state: driver?.state ?? "", status: driver?.status === "Off Duty" ? "Off Duty" : "Available",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      if (driver) {
        await api(`/api/drivers/${driver.id}`, { method: "PATCH", body: form });
        toast("Driver updated");
      } else {
        const r = await api<{ invited: boolean; linked: boolean }>("/api/drivers", { body: form });
        toast(r.invited ? `Driver added and invited at ${form.email}` : "Driver added");
      }
      onSaved();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <Modal wide title={driver ? `Edit ${driver.name}` : "Add a driver"} onClose={onClose}>
      <form onSubmit={submit} className="grid grid-cols-2 gap-3">
        <Field label="Name" className="col-span-2 sm:col-span-1"><input className={inputCls} value={form.name} onChange={set("name")} required /></Field>
        <Field label="Phone" className="col-span-2 sm:col-span-1"><input className={inputCls} value={form.phone} onChange={set("phone")} inputMode="tel" required /></Field>
        <Field label="Email (for Driver Portal login)" className="col-span-2" hint={driver ? undefined : "They're emailed an invitation."}><input className={inputCls} type="email" value={form.email} onChange={set("email")} /></Field>
        <Field label="Vehicle type"><select className={inputCls} value={form.vehicleType} onChange={set("vehicleType")}>{VEHICLE_TYPES.map((v) => <option key={v}>{v}</option>)}</select></Field>
        <Field label="Registration number"><input className={inputCls + " uppercase"} value={form.vehicleNumber} onChange={set("vehicleNumber")} placeholder="TN12AB3456" required /></Field>
        <Field label="Capacity (kg)"><input className={inputCls} type="number" min="1" max="30000" value={form.capacityKg} onChange={set("capacityKg")} required /></Field>
        <Field label="Stops per day"><input className={inputCls} type="number" min="1" max="200" value={form.maxStops} onChange={set("maxStops")} required /></Field>
        <Field label="Home hub" className="col-span-2"><select className={inputCls} value={form.hubId} onChange={set("hubId")}><option value="">None</option>{hubs?.map((h) => <option key={h.id} value={h.id}>{h.name} ({h.city})</option>)}</select></Field>
        <Field label="Base city" hint="Used to suggest assignments"><input className={inputCls} value={form.city} onChange={set("city")} /></Field>
        <Field label="State"><select className={inputCls} value={form.state} onChange={set("state")}><option value="">—</option>{INDIAN_STATES.map((s) => <option key={s}>{s}</option>)}</select></Field>
        <ErrorNote message={error} className="col-span-2" />
        <div className="col-span-2 flex gap-2"><button className={btnPrimary} disabled={busy}>{busy ? "Saving…" : driver ? "Save changes" : "Add driver"}</button><button type="button" className={btnGhost} onClick={onClose}>Cancel</button></div>
      </form>
    </Modal>
  );
}
