"use client";
import { useState, type FormEvent } from "react";
import { Building2, ScanLine, Package, ShoppingBag, FileText, AlertTriangle, Plus, Pencil, Trash2, Truck, CheckCircle2, XCircle, Copy, Lock } from "lucide-react";
import { api, useApi } from "@/lib/api-client";
import { INDIAN_STATES, formatDate, formatDateTime, plural, todayIST } from "@/lib/data";
import type { Hub, HubDetail } from "@/lib/types";
import { useApp } from "./app-context";
import { ShipmentDrawer } from "./shipment-drawer";
import { Badge, btnGhost, btnPrimary, Card, Empty, ErrorNote, Field, inputCls, Modal, PageHead, Spinner, td, th, theadRow } from "./ui";

type Tab = "overview" | "scan" | "floor" | "bags" | "manifests" | "alerts";
const TABS: { id: Tab; label: string; icon: typeof Building2 }[] = [
  { id: "overview", label: "Hubs", icon: Building2 }, { id: "scan", label: "Scan In", icon: ScanLine }, { id: "floor", label: "At Hub", icon: Package },
  { id: "bags", label: "Bags", icon: ShoppingBag }, { id: "manifests", label: "Manifests", icon: FileText }, { id: "alerts", label: "Alerts", icon: AlertTriangle },
];

const utilisation = (h: Hub) => Math.round((h.parcels / h.capacity) * 100);
const barColor = (n: number) => (n > 85 ? "#A4232E" : n > 70 ? "#A46214" : "#256B45");

export function HubsView() {
  const { isAdmin, toast } = useApp();
  const hubs = useApi<Hub[]>("/api/hubs", { refreshMs: 30_000 });
  const [tab, setTab] = useState<Tab>("overview");
  const [hubId, setHubId] = useState("");
  const [editing, setEditing] = useState<Hub | "new" | null>(null);
  const list = hubs.data ?? [];
  const current = list.find((h) => h.id === hubId) ?? list[0];
  const detail = useApi<HubDetail>(current && tab !== "overview" ? `/api/hubs/${current.id}` : null, { refreshMs: 30_000 });
  const reload = () => { hubs.reload(); detail.reload(); };
  const open = (id: string, to: Tab) => { setHubId(id); setTab(to); };

  const act = async (work: () => Promise<unknown>, message?: string) => {
    try {
      await work();
      if (message) toast(message);
      reload();
      return true;
    } catch (e) {
      toast((e as Error).message, "error");
      return false;
    }
  };

  return (
    <div className="anim-in">
      <PageHead title="Hub Operations" sub="Receive parcels, bag them by destination and move them on manifests"
        actions={<>
          {tab !== "overview" && current && <select aria-label="Hub" className={inputCls + " !w-auto"} value={current.id} onChange={(e) => setHubId(e.target.value)}>{list.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}</select>}
          {isAdmin && <button className={btnPrimary} onClick={() => setEditing("new")}><Plus size={15} /> Add Hub</button>}
        </>} />
      <div className="flex gap-2 mb-5 overflow-x-auto pb-1">
        {TABS.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)} disabled={!current && t.id !== "overview"} className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[12px] font-bold whitespace-nowrap transition-all cursor-pointer disabled:opacity-40 ${tab === t.id ? "bg-[#49131F] text-[#F8F3E9] shadow-sm" : "bg-[#FFFDF8] border border-[#E8DED0] text-[#81736D] hover:border-[#B8757D]/60 hover:text-[#302421]"}`}><t.icon size={14} />{t.label}</button>
        ))}
      </div>
      <ErrorNote className="mb-4" message={hubs.error || detail.error} onRetry={reload} />

      {tab === "overview" && (!hubs.data ? !hubs.error && <Spinner /> : !list.length ? (
        <Card><Empty icon={Building2} title="No hubs yet" text="Add your sorting centres and branch offices to scan parcels, bag them and track linehauls." action={isAdmin && <button className={btnPrimary} onClick={() => setEditing("new")}>Add a hub</button>} /></Card>
      ) : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {list.map((h) => (
            <Card key={h.id} className="p-5 hover:border-[#B8757D]/60 transition">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0"><div className="w-11 h-11 rounded-xl bg-[#49131F] text-[#F8F3E9] flex items-center justify-center font-bold text-[11px] shrink-0">{h.code.slice(0, 4)}</div><div className="min-w-0"><div className="font-display font-bold text-[15px] text-[#302421] truncate">{h.name}</div><div className="text-[11px] text-[#81736D]">{h.city}, {h.state} {h.pincode}</div></div></div>
                {isAdmin && (
                  <div className="flex gap-1 shrink-0">
                    <button aria-label={`Edit ${h.name}`} className="p-1.5 rounded-lg hover:bg-[#F3ECE0] text-[#81736D] cursor-pointer" onClick={() => setEditing(h)}><Pencil size={14} /></button>
                    <button aria-label={`Delete ${h.name}`} className="p-1.5 rounded-lg hover:bg-[#FBE8EA] text-[#A4232E] cursor-pointer" onClick={() => { if (confirm(`Delete ${h.name}?`)) void act(() => api(`/api/hubs/${h.id}`, { method: "DELETE" }), "Hub deleted"); }}><Trash2 size={14} /></button>
                  </div>
                )}
              </div>
              <div className="mt-4">
                <div className="flex justify-between text-[11px] font-bold text-[#81736D] mb-1.5"><span>Capacity used</span><span style={{ color: barColor(utilisation(h)) }}>{utilisation(h)}%</span></div>
                <div className="h-2.5 bg-[#F3ECE0] rounded-full overflow-hidden"><div className="h-full rounded-full" style={{ width: `${Math.min(100, utilisation(h))}%`, background: barColor(utilisation(h)) }} /></div>
              </div>
              <div className="grid grid-cols-3 gap-2 mt-4 text-center">
                {[[h.parcels, "Parcels"], [h.scansToday, "Scans today"], [h.capacity, "Capacity"]].map(([v, l]) => <div key={l} className="bg-[#F8F3E9] rounded-xl py-2.5"><div className="font-bold text-[14px] text-[#302421]">{v}</div><div className="text-[9px] text-[#81736D] font-bold uppercase">{l}</div></div>)}
              </div>
              <div className="flex items-center justify-between mt-4 pt-3 border-t border-[#E8DED0] text-[11px] font-bold">
                <button className="text-[#641E2B] cursor-pointer" onClick={() => open(h.id, "scan")}>Scan in →</button>
                <button className="text-[#641E2B] cursor-pointer" onClick={() => open(h.id, "floor")}>Open board →</button>
              </div>
            </Card>
          ))}
        </div>
      ))}

      {tab !== "overview" && current && (!detail.data ? !detail.error && <Spinner /> : (
        <>
          {tab === "scan" && <ScanTab detail={detail.data} reload={reload} />}
          {tab === "floor" && <FloorTab detail={detail.data} reload={reload} />}
          {tab === "bags" && <BagsTab detail={detail.data} hubs={list} act={act} />}
          {tab === "manifests" && <ManifestsTab detail={detail.data} hubs={list} act={act} />}
          {tab === "alerts" && <AlertsTab detail={detail.data} hubs={list} />}
        </>
      ))}
      {editing && <HubForm hub={editing === "new" ? null : editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />}
    </div>
  );
}

type Act = (work: () => Promise<unknown>, message?: string) => Promise<boolean>;

function ScanTab({ detail, reload }: { detail: HubDetail; reload: () => void }) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [last, setLast] = useState<{ result: string; detail: string; code: string } | null>(null);
  const [error, setError] = useState("");

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    setBusy(true); setError("");
    try {
      const r = await api<{ result: string; detail: string }>("/api/hubs/scan", { body: { hubId: detail.hub.id, code } });
      setLast({ ...r, code: code.trim().toUpperCase() });
      setCode("");
      reload();
    } catch (err) {
      setError((err as Error).message);
    }
    setBusy(false);
  };
  const tone = (result: string) => result === "ok" ? "bg-[#E7F3EC] text-[#256B45]" : result === "duplicate" ? "bg-[#FBF0DD] text-[#9E5E16]" : "bg-[#FBE8EA] text-[#A4232E]";

  return (
    <div className="grid lg:grid-cols-2 gap-5 items-start">
      <Card className="p-5">
        <h3 className="font-display font-bold text-[16px] mb-1">Receive a parcel at {detail.hub.name}</h3>
        <p className="text-[12px] text-[#81736D] mb-4">Scan the label&apos;s QR code with a handheld scanner, or type the tracking or courier number.</p>
        <form onSubmit={submit} className="flex gap-2">
          <input className={inputCls + " mono uppercase !text-[15px]"} value={code} onChange={(e) => setCode(e.target.value)} placeholder="SS…" autoFocus aria-label="Tracking ID to scan" />
          <button className={btnPrimary} disabled={busy || !code.trim()}><ScanLine size={15} /> Receive</button>
        </form>
        <ErrorNote message={error} className="mt-3" />
        {last && <div role="status" className={`mt-4 rounded-xl px-4 py-3 flex gap-3 items-center ${tone(last.result)}`}>{last.result === "ok" ? <CheckCircle2 size={20} /> : <XCircle size={20} />}<div><div className="mono font-bold">{last.code}</div><div className="text-[12px] font-semibold">{last.detail}</div></div></div>}
      </Card>
      <Card className="overflow-hidden">
        <h3 className="font-display font-bold text-[16px] px-5 py-4 border-b border-[#E8DED0]">Recent scans</h3>
        {!detail.scans.length ? <Empty icon={ScanLine} title="No scans yet" /> : (
          <ul className="divide-y divide-[#E8DED0]/60 max-h-[420px] overflow-y-auto">
            {detail.scans.map((s) => <li key={s.id} className="px-5 py-2.5 flex items-center gap-3 text-[12px]"><span className={`text-[10px] font-bold uppercase rounded-full px-2 py-0.5 ${tone(s.result)}`}>{s.result}</span><span className="mono font-bold">{s.code}</span><span className="flex-1 text-[#81736D] truncate">{s.detail}</span><span className="text-[#81736D] whitespace-nowrap">{formatDateTime(s.createdAt)}</span></li>)}
          </ul>
        )}
      </Card>
    </div>
  );
}

function FloorTab({ detail, reload }: { detail: HubDetail; reload: () => void }) {
  const [selected, setSelected] = useState<string | null>(null);
  const bagged = new Map(detail.bags.flatMap((b) => b.items.map((i) => [i.shipmentId, b.code] as const)));
  return (
    <Card className="overflow-hidden">
      {!detail.parcels.length ? <Empty icon={Package} title="No parcels at this hub" text="Parcels appear here when they're scanned in or arrive on a manifest." /> : (
        <div className="overflow-x-auto">
          <table className="w-full text-[13px] min-w-[640px]">
            <thead><tr className={theadRow}>{["Tracking ID", "Destination", "Service", "Expected", "Bag", "Status"].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
            <tbody>
              {detail.parcels.map((p) => (
                <tr key={p.id} className="border-b border-[#E8DED0]/60 hover:bg-[#F6ECEE]/55 cursor-pointer" onClick={() => setSelected(p.id)}>
                  <td className={td}><span className="mono text-[12px] font-bold text-[#641E2B]">{p.trackingId}</span></td>
                  <td className={td}>{p.receiverCity} <span className="text-[#81736D]">{p.receiverPincode}</span></td>
                  <td className={td}>{p.service}</td>
                  <td className={td + (p.expectedDeliveryDate < todayIST() ? " text-[#A4232E] font-bold" : "")}>{formatDate(p.expectedDeliveryDate)}</td>
                  <td className={td + " mono text-[12px]"}>{bagged.get(p.id) ?? "—"}</td>
                  <td className={td}><Badge status={p.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {selected && <ShipmentDrawer id={selected} onClose={() => setSelected(null)} onChanged={reload} />}
    </Card>
  );
}

function BagsTab({ detail, hubs, act }: { detail: HubDetail; hubs: Hub[]; act: Act }) {
  const others = hubs.filter((h) => h.id !== detail.hub.id);
  const [destination, setDestination] = useState("");
  const dest = others.find((h) => h.id === destination)?.id ?? others[0]?.id;

  return (
    <div className="space-y-5">
      <Card className="p-5 flex flex-wrap gap-3 items-end">
        {!others.length ? <p className="text-[12px] text-[#81736D]">Add a second hub to send bags between hubs.</p> : (
          <>
            <Field label="Destination hub" className="min-w-[220px]"><select className={inputCls} value={dest} onChange={(e) => setDestination(e.target.value)}>{others.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}</select></Field>
            <button className={btnPrimary} onClick={() => act(() => api("/api/bags", { body: { originHubId: detail.hub.id, destinationHubId: dest } }), "Bag created")}><Plus size={15} /> New bag</button>
          </>
        )}
      </Card>
      {!detail.bags.length ? <Card><Empty icon={ShoppingBag} title="No open or sealed bags" /></Card> : (
        <div className="grid md:grid-cols-2 gap-4">{detail.bags.map((b) => <BagCard key={b.id} bag={b} parcels={detail.parcels} act={act} />)}</div>
      )}
    </div>
  );
}

function BagCard({ bag, parcels, act }: { bag: HubDetail["bags"][number]; parcels: HubDetail["parcels"]; act: Act }) {
  const [code, setCode] = useState("");
  const [seal, setSeal] = useState("");
  const patch = (body: unknown, message?: string) => act(() => api(`/api/bags/${bag.id}`, { method: "PATCH", body }), message);
  const bagged = new Set(bag.items.map((i) => i.shipmentId));
  const suggestions = parcels.filter((p) => !bagged.has(p.id) && p.destinationHubId === bag.destinationHubId);

  return (
    <Card className="p-4">
      <div className="flex justify-between items-start gap-2">
        <div><div className="mono font-bold text-[#641E2B]">{bag.code}</div><div className="text-[12px] text-[#81736D]">{bag.fromName} → {bag.toName} · {bag.items.length} parcel{bag.items.length === 1 ? "" : "s"}{bag.sealNo ? ` · seal ${bag.sealNo}` : ""}</div></div>
        <span className={`text-[10px] font-bold px-2 py-1 rounded-full ${bag.status === "Open" ? "bg-[#FBF0DD] text-[#9E5E16]" : "bg-[#E7F3EC] text-[#256B45]"}`}>{bag.status.toUpperCase()}{bag.onManifest ? " · ON MANIFEST" : ""}</span>
      </div>
      {bag.items.length > 0 && (
        <ul className="mt-3 space-y-1 max-h-40 overflow-y-auto">
          {bag.items.map((i) => <li key={i.shipmentId} className="flex justify-between text-[12px] bg-[#F8F3E9] rounded-lg px-2.5 py-1.5"><span><span className="mono font-bold">{i.trackingId}</span> · {i.city}</span>{bag.status === "Open" && <button aria-label={`Remove ${i.trackingId}`} className="text-[#A4232E] cursor-pointer" onClick={() => patch({ action: "remove", shipmentId: i.shipmentId })}><XCircle size={14} /></button>}</li>)}
        </ul>
      )}
      {bag.status === "Open" && (
        <>
          <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); void patch({ action: "add", code }).then((ok) => ok && setCode("")); }}>
            <input className={inputCls + " mono uppercase !py-2"} value={code} onChange={(e) => setCode(e.target.value)} placeholder="Add tracking ID" aria-label="Tracking ID to add" list={`bag-${bag.id}`} required />
            <datalist id={`bag-${bag.id}`}>{suggestions.map((p) => <option key={p.id} value={p.trackingId}>{p.receiverCity}</option>)}</datalist>
            <button className={btnGhost + " !py-2"}>Add</button>
          </form>
          <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); void patch({ action: "seal", sealNo: seal }, `${bag.code} sealed`); }}>
            <input className={inputCls + " !py-2"} value={seal} onChange={(e) => setSeal(e.target.value)} placeholder="Seal number" aria-label="Seal number" required />
            <button className={btnPrimary + " !py-2"} disabled={!bag.items.length}><Lock size={13} /> Seal</button>
          </form>
        </>
      )}
      {!bag.onManifest && <button className="mt-2 text-[11px] font-bold text-[#A4232E] cursor-pointer" onClick={() => { if (confirm(`Delete ${bag.code}? Its parcels stay at the hub.`)) void act(() => api(`/api/bags/${bag.id}`, { method: "DELETE" }), "Bag deleted"); }}>Delete bag</button>}
    </Card>
  );
}

function ManifestsTab({ detail, hubs, act }: { detail: HubDetail; hubs: Hub[]; act: Act }) {
  const others = hubs.filter((h) => h.id !== detail.hub.id);
  const [destination, setDestination] = useState("");
  const [vehicle, setVehicle] = useState("");
  const dest = others.find((h) => h.id === destination)?.id ?? others[0]?.id;
  const patch = (id: string, body: unknown, message?: string) => act(() => api(`/api/manifests/${id}`, { method: "PATCH", body }), message);

  return (
    <div className="space-y-5">
      {others.length > 0 && (
        <Card className="p-5">
          <form className="flex flex-wrap gap-3 items-end" onSubmit={(e) => { e.preventDefault(); void act(() => api("/api/manifests", { body: { originHubId: detail.hub.id, destinationHubId: dest, vehicleNumber: vehicle } }), "Manifest created").then((ok) => ok && setVehicle("")); }}>
            <Field label="Destination hub" className="min-w-[200px]"><select className={inputCls} value={dest} onChange={(e) => setDestination(e.target.value)}>{others.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}</select></Field>
            <Field label="Vehicle number"><input className={inputCls + " uppercase"} value={vehicle} onChange={(e) => setVehicle(e.target.value)} placeholder="TN12AB3456" required minLength={5} /></Field>
            <button className={btnPrimary}><Plus size={15} /> New manifest</button>
          </form>
        </Card>
      )}
      {!detail.manifests.length ? <Card><Empty icon={FileText} title="No manifests yet" text="A manifest lists the sealed bags travelling on one vehicle." /></Card> : (
        <div className="space-y-4">
          {detail.manifests.map((m) => {
            const outbound = m.originHubId === detail.hub.id;
            const ready = detail.bags.filter((b) => b.status === "Sealed" && !b.onManifest && b.destinationHubId === m.destinationHubId);
            return (
              <Card key={m.id} className="p-4 sm:p-5">
                <div className="flex flex-wrap justify-between gap-3 items-start">
                  <div>
                    <div className="flex items-center gap-2"><span className="mono font-bold text-[#641E2B]">{m.code}</span><span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${m.status === "Draft" ? "bg-[#FBF0DD] text-[#9E5E16]" : m.status === "Dispatched" ? "bg-[#F4E7E9] text-[#641E2B]" : "bg-[#E7F3EC] text-[#256B45]"}`}>{m.status.toUpperCase()}</span></div>
                    <div className="text-[12px] text-[#81736D] mt-0.5"><Truck size={12} className="inline mr-1" />{m.vehicleNumber} · {m.fromName} → {m.toName}</div>
                    <div className="text-[11px] text-[#81736D]">{m.departedAt ? `Left ${formatDateTime(m.departedAt)}` : `Created ${formatDateTime(m.createdAt)}`}{m.arrivedAt ? ` · Arrived ${formatDateTime(m.arrivedAt)}` : ""}</div>
                  </div>
                  <div className="flex gap-2 flex-wrap">
                    {m.status === "Draft" && outbound && <button className={btnPrimary} disabled={!m.bags.length} onClick={() => patch(m.id, { action: "dispatch" }, `${m.code} dispatched`)}><Truck size={14} /> Dispatch</button>}
                    {m.status === "Dispatched" && !outbound && <button className={btnPrimary} onClick={() => patch(m.id, { action: "arrive" }, `${m.code} received`)}><CheckCircle2 size={14} /> Mark arrived</button>}
                    {m.status === "Dispatched" && outbound && <span className="text-[12px] text-[#81736D] self-center">Mark arrived from the {m.toName} board</span>}
                    <button className={btnGhost} onClick={() => act(() => navigator.clipboard.writeText([m.code, `${m.fromName} → ${m.toName}`, `Vehicle ${m.vehicleNumber}`, ...m.bags.map((b) => `${b.code} (${plural(b.parcels, "parcel")})`)].join("\n")), "Manifest copied")}><Copy size={14} /> Copy</button>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 mt-3">
                  {m.bags.map((b) => <span key={b.bagId} className="inline-flex items-center gap-1.5 text-[12px] bg-[#F8F3E9] border border-[#E8DED0] rounded-lg px-2.5 py-1.5"><span className="mono font-bold">{b.code}</span>{plural(b.parcels, "parcel")}{m.status === "Draft" && outbound && <button aria-label={`Remove ${b.code}`} className="text-[#A4232E] cursor-pointer" onClick={() => patch(m.id, { action: "remove-bag", bagId: b.bagId })}><XCircle size={13} /></button>}</span>)}
                  {m.status === "Draft" && outbound && (ready.length ? ready.map((b) => <button key={b.id} className="text-[12px] font-bold text-[#641E2B] border border-dashed border-[#B8757D] rounded-lg px-2.5 py-1.5 cursor-pointer" onClick={() => patch(m.id, { action: "add-bag", bagId: b.id })}>+ {b.code} ({b.items.length})</button>)
                    : !m.bags.length && <span className="text-[12px] text-[#81736D]">Seal a bag for {m.toName} to add it here.</span>)}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

function AlertsTab({ detail, hubs }: { detail: HubDetail; hubs: Hub[] }) {
  const today = todayIST();
  const here = hubs.find((h) => h.id === detail.hub.id);
  const late = detail.parcels.filter((p) => p.expectedDeliveryDate < today);
  const alerts = [
    ...(here && utilisation(here) > 85 ? [{ title: "Hub is nearly full", body: `${here.parcels} of ${here.capacity} parcel spaces are used.` }] : []),
    ...(late.length ? [{ title: `${late.length} parcel${late.length > 1 ? "s" : ""} past the expected date`, body: late.map((p) => p.trackingId).join(", ") }] : []),
    ...detail.manifests.filter((m) => m.status === "Dispatched" && m.destinationHubId === detail.hub.id).map((m) => ({ title: `${m.code} is on the way`, body: `From ${m.fromName} on ${m.vehicleNumber}, left ${formatDateTime(m.departedAt)}.` })),
  ];
  return (
    <div className="space-y-3">
      {!alerts.length ? <Card><Empty icon={CheckCircle2} title="No alerts for this hub" /></Card> : alerts.map((a) => (
        <Card key={a.title} className="p-4 flex gap-3"><AlertTriangle size={18} className="text-[#A46214] shrink-0 mt-0.5" /><div><div className="font-bold text-[13px]">{a.title}</div><div className="text-[12px] text-[#81736D] mt-0.5 break-words">{a.body}</div></div></Card>
      ))}
    </div>
  );
}

function HubForm({ hub, onClose, onSaved }: { hub: Hub | null; onClose: () => void; onSaved: () => void }) {
  const { toast } = useApp();
  const [form, setForm] = useState({ code: hub?.code ?? "", name: hub?.name ?? "", city: hub?.city ?? "", state: hub?.state ?? "", pincode: hub?.pincode ?? "", capacity: String(hub?.capacity ?? 500) });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      await api(hub ? `/api/hubs/${hub.id}` : "/api/hubs", { method: hub ? "PATCH" : "POST", body: form });
      toast(hub ? "Hub updated" : "Hub added");
      onSaved();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };
  return (
    <Modal title={hub ? `Edit ${hub.name}` : "Add a hub"} onClose={onClose}>
      <form onSubmit={submit} className="grid grid-cols-2 gap-3">
        <Field label="Name" className="col-span-2"><input className={inputCls} value={form.name} onChange={set("name")} placeholder="Chennai North Hub" required /></Field>
        <Field label="Short code"><input className={inputCls + " uppercase"} value={form.code} onChange={set("code")} placeholder="CHN1" required maxLength={10} /></Field>
        <Field label="Parcel capacity"><input className={inputCls} type="number" min="1" value={form.capacity} onChange={set("capacity")} required /></Field>
        <Field label="City"><input className={inputCls} value={form.city} onChange={set("city")} required /></Field>
        <Field label="PIN code"><input className={inputCls} value={form.pincode} onChange={set("pincode")} inputMode="numeric" maxLength={6} /></Field>
        <Field label="State" className="col-span-2"><select className={inputCls} value={form.state} onChange={set("state")} required><option value="">Choose a state</option>{INDIAN_STATES.map((s) => <option key={s}>{s}</option>)}</select></Field>
        <ErrorNote message={error} className="col-span-2" />
        <div className="col-span-2 flex gap-2"><button className={btnPrimary} disabled={busy}>{busy ? "Saving…" : "Save hub"}</button><button type="button" className={btnGhost} onClick={onClose}>Cancel</button></div>
      </form>
    </Modal>
  );
}
