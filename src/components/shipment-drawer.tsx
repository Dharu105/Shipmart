"use client";
import { useState } from "react";
import { Phone, Mail, Printer, Eye, Copy, Share2, Navigation, FileText, RefreshCw, Pencil, AlertTriangle, ShieldCheck, ShieldAlert } from "lucide-react";
import { api, useApi } from "@/lib/api-client";
import { COURIERS, EXCEPTION_CATEGORIES, NEXT_STATUSES, PROGRESS, SEVERITIES, formatDate, formatDateTime, formatINR, isClosed, statusColor, type Status } from "@/lib/data";
import { downloadInvoice } from "@/lib/pdf";
import { isUnaltered, type Driver, type Hub, type ShipmentDetail } from "@/lib/types";
import { useApp } from "./app-context";
import { PodForm } from "./pod-form";
import { printLabel, ShippingLabel } from "./shipping-label";
import { Badge, btnDanger, btnGhost, btnPrimary, ErrorNote, Field, inputCls, Modal, Spinner } from "./ui";

export const trackingLink = (trackingId: string) => `${window.location.origin}/track/${trackingId}`;

export function ShipmentDrawer({ id, onClose, onChanged }: { id: string; onClose: () => void; onChanged?: () => void }) {
  const { data, error, reload } = useApi<ShipmentDetail>(`/api/shipments/${id}`);
  const refresh = () => { reload(); onChanged?.(); };
  return (
    <Modal wide onClose={onClose}
      title={data ? `${data.shipment.senderName} → ${data.shipment.receiverName}` : "Shipment"}
      sub={data && <><span className="mono font-bold text-[#641E2B]">{data.shipment.trackingId}</span> · Booked {formatDate(data.shipment.createdAt)} · {data.shipment.senderCity} → {data.shipment.receiverCity}</>}>
      <ErrorNote message={error} onRetry={reload} />
      {!data ? !error && <Spinner /> : <Body detail={data} refresh={refresh} />}
    </Modal>
  );
}

function Body({ detail, refresh }: { detail: ShipmentDetail; refresh: () => void }) {
  const { me, go, toast } = useApp();
  const s = detail.shipment;
  const [panel, setPanel] = useState<null | "label" | "pod" | "edit" | "exception" | Status>(null);
  const [note, setNote] = useState("");
  const [hubId, setHubId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { data: drivers } = useApi<Driver[]>("/api/drivers");
  const { data: hubs } = useApi<Hub[]>("/api/hubs");
  const closed = isClosed(s.status);
  const next = NEXT_STATUSES[s.status as Status] ?? [];

  const run = async (work: () => Promise<unknown>, done: string) => {
    setBusy(true); setError("");
    try {
      await work();
      toast(done);
      setPanel(null); setNote("");
      refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const setStatus = (status: Status) =>
    run(() => api(`/api/shipments/${s.id}/status`, { body: { status, note: note || undefined, hubId: hubId || undefined } }), `${s.trackingId}: ${status}`);
  const patch = (body: Record<string, unknown>, done: string) => run(() => api(`/api/shipments/${s.id}`, { method: "PATCH", body }), done);
  const onStatus = (status: Status) => {
    setError(""); setNote("");
    if (status === "Delivered") setPanel("pod");
    else if (status === "Delivery Failed" || status === "Return Initiated" || status === "Cancelled" || (status === "At Hub" && hubs?.length)) setPanel(status);
    else void setStatus(status);
  };

  const share = async () => {
    const url = trackingLink(s.trackingId);
    if (navigator.share) await navigator.share({ title: `Track ${s.trackingId}`, url }).catch(() => {});
    else {
      await navigator.clipboard.writeText(url);
      toast("Tracking link copied");
    }
  };

  const party = (title: string, p: { name: string; address: string; city: string; state: string; pin: string; phone: string; email: string | null }, highlight?: boolean) => (
    <div className={`${highlight ? "bg-[#F6ECEE]/60 border-[#B8757D]/30" : "bg-[#F8F3E9]/70 border-[#E8DED0]"} border rounded-2xl p-4`}>
      <div className="text-[10px] font-bold uppercase tracking-widest text-[#81736D] mb-2">{title}</div>
      <div className="font-bold text-[13px] text-[#302421]">{p.name}</div>
      <div className="text-[12px] text-[#81736D] mt-0.5">{p.address}, {p.city}, {p.state} {p.pin}</div>
      <a href={`tel:+91${p.phone}`} className="text-[12px] text-[#81736D] flex items-center gap-1.5 mt-1"><Phone size={11} />{p.phone}</a>
      {p.email && <div className="text-[12px] text-[#81736D] flex items-center gap-1.5 break-all"><Mail size={11} />{p.email}</div>}
    </div>
  );

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <Badge status={s.status} />
        <span className="text-[12px] font-bold text-[#81736D]">{s.service} · Expected {formatDate(s.expectedDeliveryDate)}{s.currentHubName ? ` · At ${s.currentHubName}` : ""}</span>
      </div>
      <div className="h-2.5 bg-[#F3ECE0] rounded-full overflow-hidden"><div className="h-full rounded-full transition-all" style={{ width: `${PROGRESS[s.status as Status]}%`, background: statusColor(s.status) }} /></div>

      {next.length > 0 && (
        <div>
          <div className="text-[10px] font-bold uppercase tracking-widest text-[#81736D] mb-2">Update status</div>
          <div className="flex flex-wrap gap-2">
            {next.map((n) => (
              <button key={n} disabled={busy} onClick={() => onStatus(n)}
                className={n === "Delivered" ? btnPrimary : n === "Cancelled" || n === "Delivery Failed" ? btnDanger : btnGhost}>
                {n === "Cancelled" ? "Cancel booking" : n === "Delivered" ? "Record delivery" : n === "Return Initiated" ? "Start return" : n}
              </button>
            ))}
          </div>
        </div>
      )}
      <ErrorNote message={error} />

      {panel === "pod" && <div className="border border-[#E8DED0] rounded-2xl p-4"><PodForm shipment={s} onDone={() => { setPanel(null); refresh(); }} /></div>}
      {(panel === "Delivery Failed" || panel === "Return Initiated" || panel === "Cancelled" || panel === "At Hub") && (
        <form className="border border-[#E8DED0] rounded-2xl p-4 space-y-3" onSubmit={(e) => { e.preventDefault(); void setStatus(panel); }}>
          {panel === "At Hub" ? (
            <Field label="Which hub?"><select className={inputCls} value={hubId} onChange={(e) => setHubId(e.target.value)} required><option value="">Choose a hub</option>{hubs?.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}</select></Field>
          ) : (
            <Field label="Reason"><input className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} required={panel !== "Cancelled"} autoFocus /></Field>
          )}
          <div className="flex gap-2"><button className={btnPrimary} disabled={busy}>Confirm: {panel}</button><button type="button" className={btnGhost} onClick={() => setPanel(null)}>Back</button></div>
        </form>
      )}

      <div className="grid sm:grid-cols-2 gap-3">
        {party("Sender", { name: s.senderName, address: s.senderAddress, city: s.senderCity, state: s.senderState, pin: s.senderPincode, phone: s.senderPhone, email: s.senderEmail })}
        {party("Receiver", { name: s.receiverName, address: s.receiverAddress, city: s.receiverCity, state: s.receiverState, pin: s.receiverPincode, phone: s.receiverPhone, email: s.receiverEmail }, true)}
      </div>
      {!closed && panel !== "edit" && <button className="text-[12px] font-bold text-[#641E2B] inline-flex items-center gap-1.5 cursor-pointer" onClick={() => setPanel("edit")}><Pencil size={12} /> Edit receiver contact or address</button>}
      {panel === "edit" && <EditReceiver shipment={s} busy={busy} onCancel={() => setPanel(null)} onSave={(body) => patch(body, "Receiver details updated")} />}

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {[
          ["Contents", s.description], ["Weight", `${s.actualWeight} kg × ${s.numPackages}`], ["Size", `${s.lengthCm}×${s.widthCm}×${s.heightCm} cm`],
          ["Chargeable", `${s.chargeableWeight} kg`], ["Pickup", `${formatDate(s.pickupDate)}, ${s.pickupWindow}`], ["Payment", s.codAmountPaise ? `COD ${formatINR(s.codAmountPaise)}` : "Prepaid"],
        ].map(([label, value]) => (
          <div key={label} className="bg-[#F8F3E9] border border-[#E8DED0]/70 rounded-xl p-3">
            <div className="text-[10px] font-bold uppercase tracking-wide text-[#81736D]">{label}</div>
            <div className="text-[12px] font-bold text-[#302421] mt-1 leading-snug">{value}</div>
          </div>
        ))}
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <Field label="Driver">
          <select className={inputCls} value={s.driverId ?? ""} disabled={closed || busy} onChange={(e) => patch({ driverId: e.target.value || null }, "Driver updated")}>
            <option value="">Unassigned</option>
            {drivers?.map((d) => <option key={d.id} value={d.id}>{d.name} · {d.vehicleNumber}</option>)}
            {s.driverId && !drivers?.some((d) => d.id === s.driverId) && <option value={s.driverId}>{s.driverName}</option>}
          </select>
        </Field>
        <CourierBox key={s.courierTrackingNumber ?? "none"} detail={detail} busy={busy} closed={closed} onSave={(body) => patch(body, "Courier details saved")}
          onSync={() => run(async () => {
            const r = await api<{ added: number }>(`/api/shipments/${s.id}/courier`, { method: "POST" });
            if (!r.added) throw new Error("No new updates from the courier yet.");
          }, "Courier updates added")} />
      </div>

      <div className="bg-[#F8F3E9] border border-[#E8DED0] rounded-2xl p-4">
        <div className="text-[10px] font-bold uppercase tracking-widest text-[#81736D] mb-2">Price</div>
        <div className="space-y-1.5 text-[12px]">
          {s.priceLines.map((l) => <div key={l.label} className="flex justify-between gap-3"><span className="text-[#81736D]">{l.label}</span><span className="font-bold">{formatINR(l.paise)}</span></div>)}
          <div className="flex justify-between border-t border-[#E8DED0] pt-2"><span className="font-bold">Total</span><span className="font-bold text-[#641E2B]">{formatINR(s.totalPaise)}</span></div>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-3">
          <div className="text-[10px] font-bold uppercase tracking-widest text-[#81736D]">History</div>
          <span className={`text-[11px] font-bold inline-flex items-center gap-1 ${isUnaltered(detail.integrity) ? "text-[#256B45]" : "text-[#A4232E]"}`}>
            {isUnaltered(detail.integrity) ? <><ShieldCheck size={13} /> Verified, unchanged</> : <><ShieldAlert size={13} /> Record was altered</>}
          </span>
        </div>
        <ol className="space-y-3 border-l-2 border-[#E8DED0] ml-1.5 pl-4">
          {[...detail.events].reverse().map((e) => (
            <li key={e.id} className="relative">
              <span className="absolute -left-[23px] top-1 w-2.5 h-2.5 rounded-full" style={{ background: statusColor(e.status ?? "") }} />
              <div className="text-[13px] font-semibold text-[#302421]">{e.message}</div>
              <div className="text-[11px] text-[#81736D]">{[formatDateTime(e.occurredAt), e.location, e.actorName].filter(Boolean).join(" · ")}</div>
            </li>
          ))}
        </ol>
      </div>

      {detail.pod && (
        <div className="bg-[#E7F3EC] border border-[#256B45]/20 rounded-xl p-3.5 text-[12px] text-[#256B45]">
          <div className="font-bold">Received by {detail.pod.recipientName} ({detail.pod.relationship}) · {formatDateTime(detail.pod.capturedAt)}</div>
          <div>{[detail.pod.otpVerified ? "Delivery code verified" : "No delivery code", detail.pod.signature && "Signature", detail.pod.photo && "Photo", detail.pod.latitude !== null && "GPS"].filter(Boolean).join(" · ")}. Open TrustProof for the evidence.</div>
        </div>
      )}

      {detail.exceptions.length > 0 && (
        <div className="space-y-2">
          {detail.exceptions.map((x) => (
            <div key={x.id} className="border border-[#E8DED0] rounded-xl p-3 text-[12px] flex gap-2.5 items-start">
              <AlertTriangle size={14} className="text-[#A46214] mt-0.5" />
              <div className="flex-1"><div className="font-bold">{x.category}</div><div className="text-[#81736D]">{x.resolution ?? x.description}</div></div>
              <Badge status={x.status} />
            </div>
          ))}
        </div>
      )}

      {panel === "exception" && <ExceptionForm shipmentId={s.id} busy={busy} onCancel={() => setPanel(null)} onSave={(body) => run(() => api("/api/exceptions", { body }), "Exception reported")} />}
      {panel === "label" && <ShippingLabel shipment={s} companyName={me.company.name} />}

      <div className="flex gap-2 flex-wrap">
        <button className={btnPrimary} onClick={() => go("tracking", s.trackingId)}><Navigation size={15} /> Track</button>
        <button className={btnGhost} onClick={() => go("trustproof", s.trackingId)}><ShieldCheck size={15} /> TrustProof</button>
        <button className={btnGhost} onClick={() => { if (!printLabel(s, me.company.name)) toast("Allow pop-ups to print the label", "error"); }}><Printer size={15} /> Print label</button>
        <button className={btnGhost} onClick={() => setPanel(panel === "label" ? null : "label")}><Eye size={15} /> {panel === "label" ? "Hide label" : "View label"}</button>
        <button className={btnGhost} onClick={() => downloadInvoice(s, me.company)}><FileText size={15} /> Invoice PDF</button>
        <button className={btnGhost} onClick={() => navigator.clipboard.writeText(s.trackingId).then(() => toast("Tracking ID copied"))}><Copy size={15} /> Copy ID</button>
        <button className={btnGhost} onClick={share}><Share2 size={15} /> Share tracking link</button>
        <button className={btnGhost} onClick={() => setPanel("exception")}><AlertTriangle size={15} /> Report a problem</button>
      </div>
    </div>
  );
}

function EditReceiver({ shipment: s, busy, onSave, onCancel }: { shipment: ShipmentDetail["shipment"]; busy: boolean; onSave: (b: Record<string, unknown>) => void; onCancel: () => void }) {
  const [form, setForm] = useState({ receiverName: s.receiverName, receiverPhone: s.receiverPhone, receiverEmail: s.receiverEmail ?? "", receiverAddress: s.receiverAddress });
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));
  return (
    <form className="border border-[#E8DED0] rounded-2xl p-4 grid sm:grid-cols-2 gap-3" onSubmit={(e) => { e.preventDefault(); onSave(form); }}>
      <Field label="Name"><input className={inputCls} value={form.receiverName} onChange={set("receiverName")} required /></Field>
      <Field label="Phone"><input className={inputCls} value={form.receiverPhone} onChange={set("receiverPhone")} required /></Field>
      <Field label="Email" className="sm:col-span-2"><input className={inputCls} type="email" value={form.receiverEmail} onChange={set("receiverEmail")} /></Field>
      <Field label="Address" className="sm:col-span-2" hint="City and PIN code can't change after booking, because they set the price. Cancel and rebook instead."><input className={inputCls} value={form.receiverAddress} onChange={set("receiverAddress")} required /></Field>
      <div className="flex gap-2 sm:col-span-2"><button className={btnPrimary} disabled={busy}>Save</button><button type="button" className={btnGhost} onClick={onCancel}>Cancel</button></div>
    </form>
  );
}

function CourierBox({ detail, busy, closed, onSave, onSync }: { detail: ShipmentDetail; busy: boolean; closed: boolean; onSave: (b: Record<string, unknown>) => void; onSync: () => void }) {
  const { me } = useApp();
  const s = detail.shipment;
  const [name, setName] = useState(s.courierName ?? COURIERS[0]);
  const [number, setNumber] = useState(s.courierTrackingNumber ?? "");
  const changed = number.trim() !== (s.courierTrackingNumber ?? "") || (!!s.courierTrackingNumber && name !== s.courierName);
  return (
    <div>
      <span className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#81736D] mb-1.5">Courier partner</span>
      <div className="flex gap-2">
        <select aria-label="Courier" className={inputCls + " !w-28"} value={name} disabled={closed} onChange={(e) => setName(e.target.value)}>{COURIERS.map((c) => <option key={c}>{c}</option>)}</select>
        <input aria-label="Courier tracking number" className={inputCls} value={number} disabled={closed} onChange={(e) => setNumber(e.target.value)} placeholder="Tracking number" />
      </div>
      <div className="mt-2 flex gap-2 items-center flex-wrap">
        {changed && <button className={btnGhost + " !py-1.5"} disabled={busy} onClick={() => onSave({ courierName: name, courierTrackingNumber: number.trim() })}>Save</button>}
        {!changed && s.courierTrackingNumber && me.integrations.courier && <button className={btnGhost + " !py-1.5"} disabled={busy} onClick={onSync}><RefreshCw size={13} className={busy ? "animate-spin" : ""} /> Get courier updates</button>}
        <span className="text-[11px] text-[#81736D]">
          {!me.integrations.courier ? "Live courier updates need a Ship24 key (see Settings)." : s.courierSyncedAt ? `Checked ${formatDateTime(s.courierSyncedAt)}` : ""}
        </span>
      </div>
    </div>
  );
}

export function ExceptionForm({ shipmentId, busy, onSave, onCancel }: { shipmentId?: string; busy: boolean; onSave: (b: Record<string, unknown>) => void; onCancel: () => void }) {
  const [form, setForm] = useState({ shipment: shipmentId ?? "", category: EXCEPTION_CATEGORIES[0] as string, severity: "Medium", description: "" });
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));
  return (
    <form className="border border-[#E8DED0] rounded-2xl p-4 grid sm:grid-cols-2 gap-3" onSubmit={(e) => { e.preventDefault(); onSave(form); }}>
      {!shipmentId && <Field label="Tracking ID" className="sm:col-span-2"><input className={inputCls + " mono uppercase"} value={form.shipment} onChange={set("shipment")} required /></Field>}
      <Field label="Problem"><select className={inputCls} value={form.category} onChange={set("category")}>{EXCEPTION_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
      <Field label="Severity"><select className={inputCls} value={form.severity} onChange={set("severity")}>{SEVERITIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
      <Field label="What happened?" className="sm:col-span-2"><textarea className={inputCls} rows={3} value={form.description} onChange={set("description")} minLength={5} maxLength={500} required /></Field>
      <div className="flex gap-2 sm:col-span-2"><button className={btnPrimary} disabled={busy}>Report</button><button type="button" className={btnGhost} onClick={onCancel}>Cancel</button></div>
    </form>
  );
}
