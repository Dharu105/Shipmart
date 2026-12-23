"use client";
import { useState, type FormEvent } from "react";
import { User, MapPinned, Package, Calculator, CheckCircle2, Printer, FileText, Navigation, PlusCircle, AlertTriangle } from "lucide-react";
import { api } from "@/lib/api-client";
import { CITIES, INDIAN_STATES, PICKUP_WINDOWS, SERVICES, formatDate, formatINR, pinMatchesState, todayIST, type Service } from "@/lib/data";
import { expectedDelivery, quote } from "@/lib/pricing";
import { downloadInvoice } from "@/lib/pdf";
import type { Shipment } from "@/lib/types";
import { useApp } from "./app-context";
import { printLabel } from "./shipping-label";
import { btnGhost, btnPrimary, Card, ErrorNote, Field, inputCls, PageHead } from "./ui";

type Party = { name: string; phone: string; email: string; address: string; city: string; state: string; pincode: string };
const emptyParty: Party = { name: "", phone: "", email: "", address: "", city: "", state: "", pincode: "" };
const emptyParcel = { description: "", actualWeight: "", lengthCm: "", widthCm: "", heightCm: "", numPackages: "1", service: "Standard" as Service, paymentMode: "Prepaid" as "Prepaid" | "COD", codAmount: "", pickupDate: "", pickupWindow: PICKUP_WINDOWS[0] as string };

function PartyFields({ title, icon: Icon, value, onChange }: { title: string; icon: typeof User; value: Party; onChange: (p: Party) => void }) {
  const set = (k: keyof Party) => (e: { target: { value: string } }) => {
    const next = { ...value, [k]: e.target.value };
    // Picking a known city fills in its state.
    if (k === "city") {
      const match = Object.keys(CITIES).find((c) => c.toLowerCase() === e.target.value.trim().toLowerCase());
      if (match) next.state = CITIES[match][0];
    }
    onChange(next);
  };
  return (
    <Card className="p-5">
      <h3 className="font-display font-bold text-[16px] flex items-center gap-2 mb-4"><Icon size={17} className="text-[#641E2B]" />{title}</h3>
      <div className="grid sm:grid-cols-2 gap-3">
        <Field label="Name"><input className={inputCls} value={value.name} onChange={set("name")} required /></Field>
        <Field label="Phone"><input className={inputCls} value={value.phone} onChange={set("phone")} inputMode="tel" placeholder="10-digit number" required /></Field>
        <Field label="Email (optional)" className="sm:col-span-2" hint={title === "Receiver" ? "Needed to email tracking updates and the delivery code." : undefined}><input className={inputCls} type="email" value={value.email} onChange={set("email")} /></Field>
        <Field label="Address" className="sm:col-span-2"><input className={inputCls} value={value.address} onChange={set("address")} placeholder="House / flat, street, area, landmark" required minLength={5} /></Field>
        <Field label="City"><input className={inputCls} value={value.city} onChange={set("city")} list="indian-cities" required /></Field>
        <Field label="PIN code"><input className={inputCls} value={value.pincode} onChange={(e) => onChange({ ...value, pincode: e.target.value.replace(/\D/g, "").slice(0, 6) })} inputMode="numeric" pattern="[1-9][0-9]{5}" title="6-digit PIN code" required /></Field>
        <Field label="State" className="sm:col-span-2"><select className={inputCls} value={value.state} onChange={set("state")} required><option value="">Choose a state</option>{INDIAN_STATES.map((s) => <option key={s}>{s}</option>)}</select></Field>
      </div>
      {value.pincode.length === 6 && !pinMatchesState(value.pincode, value.state) && (
        <p className="mt-2 text-[12px] font-semibold text-[#9E5E16] flex items-center gap-1.5"><AlertTriangle size={13} />PIN {value.pincode} doesn&apos;t usually belong to {value.state}. Please check.</p>
      )}
    </Card>
  );
}

export function BookView() {
  const { me, go, toast } = useApp();
  const c = me.company;
  const home: Party = { name: c.name, phone: c.phone ?? "", email: c.supportEmail ?? "", address: c.address ?? "", city: c.city ?? "", state: c.state ?? "", pincode: c.pincode ?? "" };
  const [sender, setSender] = useState<Party>(home);
  const [receiver, setReceiver] = useState<Party>(emptyParty);
  const [parcel, setParcel] = useState(() => ({ ...emptyParcel, pickupDate: todayIST() }));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [booked, setBooked] = useState<{ shipment: Shipment; emailed: string[]; failed: string[] } | null>(null);
  const set = (k: keyof typeof parcel) => (e: { target: { value: string } }) => setParcel((p) => ({ ...p, [k]: e.target.value }));

  const num = (v: string) => Math.max(0, Number(v) || 0);
  const ready = num(parcel.actualWeight) > 0;
  const price = quote(c.rateCard, {
    service: parcel.service, paymentMode: parcel.paymentMode, actualWeight: num(parcel.actualWeight),
    lengthCm: num(parcel.lengthCm), widthCm: num(parcel.widthCm), heightCm: num(parcel.heightCm), numPackages: num(parcel.numPackages) || 1,
  });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      const result = await api<{ shipment: Shipment; emailed: string[]; failed: string[] }>("/api/shipments", {
        body: { sender, receiver, ...parcel, codAmount: parcel.paymentMode === "COD" ? parcel.codAmount || 0 : 0 },
      });
      setBooked(result);
      toast(`Booked ${result.shipment.trackingId}`);
      window.scrollTo({ top: 0 });
    } catch (err) {
      setError((err as Error).message);
    }
    setBusy(false);
  };

  if (booked) {
    const s = booked.shipment;
    return (
      <div className="anim-in max-w-xl mx-auto">
        <Card className="p-8 text-center">
          <CheckCircle2 size={44} className="text-[#256B45] mx-auto" />
          <h2 className="font-display font-bold text-[24px] mt-3">Shipment booked</h2>
          <div className="mono text-[22px] font-bold text-[#641E2B] mt-2">{s.trackingId}</div>
          <p className="text-[13px] text-[#81736D] mt-2">{s.senderCity} → {s.receiverCity} · {formatINR(s.totalPaise)} · Expected {formatDate(s.expectedDeliveryDate)}</p>
          {booked.emailed.length > 0 && <p className="text-[12px] text-[#256B45] font-semibold mt-3">Confirmation emailed to {booked.emailed.join(" and ")}</p>}
          {booked.failed.length > 0 && <p className="text-[12px] text-[#A4232E] font-semibold mt-3">The confirmation email to {booked.failed.join(" and ")} couldn&apos;t be sent.</p>}
          <div className="flex flex-wrap justify-center gap-2 mt-6">
            <button className={btnPrimary} onClick={() => { if (!printLabel(s, c.name)) toast("Allow pop-ups to print the label", "error"); }}><Printer size={15} /> Print label</button>
            <button className={btnGhost} onClick={() => downloadInvoice(s, c)}><FileText size={15} /> Invoice PDF</button>
            <button className={btnGhost} onClick={() => go("tracking", s.trackingId)}><Navigation size={15} /> Track</button>
            <button className={btnGhost} onClick={() => { setBooked(null); setReceiver(emptyParty); setParcel({ ...emptyParcel, pickupDate: todayIST() }); }}><PlusCircle size={15} /> Book another</button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="anim-in">
      <PageHead title="Book Shipment" sub="Priced from your company's rate card, in rupees including GST" />
      <datalist id="indian-cities">{Object.keys(CITIES).sort().map((city) => <option key={city} value={city} />)}</datalist>
      <form onSubmit={submit} className="grid xl:grid-cols-[1fr_340px] gap-5 items-start">
        <div className="space-y-5">
          <div className="grid lg:grid-cols-2 gap-5">
            <PartyFields title="Sender" icon={User} value={sender} onChange={setSender} />
            <PartyFields title="Receiver" icon={MapPinned} value={receiver} onChange={setReceiver} />
          </div>
          <Card className="p-5">
            <h3 className="font-display font-bold text-[16px] flex items-center gap-2 mb-4"><Package size={17} className="text-[#641E2B]" />Package</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <Field label="Contents" className="col-span-2 sm:col-span-4"><input className={inputCls} value={parcel.description} onChange={set("description")} placeholder="e.g. Cotton garments" required minLength={2} /></Field>
              <Field label="Weight each (kg)"><input className={inputCls} type="number" step="0.01" min="0.01" max="1000" value={parcel.actualWeight} onChange={set("actualWeight")} required /></Field>
              <Field label="Length (cm)"><input className={inputCls} type="number" step="0.1" min="0.1" max="300" value={parcel.lengthCm} onChange={set("lengthCm")} required /></Field>
              <Field label="Width (cm)"><input className={inputCls} type="number" step="0.1" min="0.1" max="300" value={parcel.widthCm} onChange={set("widthCm")} required /></Field>
              <Field label="Height (cm)"><input className={inputCls} type="number" step="0.1" min="0.1" max="300" value={parcel.heightCm} onChange={set("heightCm")} required /></Field>
              <Field label="Packages"><input className={inputCls} type="number" min="1" max="100" value={parcel.numPackages} onChange={set("numPackages")} required /></Field>
              <Field label="Service"><select className={inputCls} value={parcel.service} onChange={set("service")}>{SERVICES.map((s) => <option key={s}>{s}</option>)}</select></Field>
              <Field label="Payment"><select className={inputCls} value={parcel.paymentMode} onChange={set("paymentMode")}><option value="Prepaid">Prepaid</option><option value="COD">Cash on delivery</option></select></Field>
              {parcel.paymentMode === "COD" && <Field label="Cash to collect (₹)"><input className={inputCls} type="number" min="1" step="0.01" value={parcel.codAmount} onChange={set("codAmount")} required /></Field>}
              <Field label="Pickup date" className="col-span-2"><input className={inputCls} type="date" min={todayIST()} value={parcel.pickupDate} onChange={set("pickupDate")} required /></Field>
              <Field label="Pickup time" className="col-span-2"><select className={inputCls} value={parcel.pickupWindow} onChange={set("pickupWindow")}>{PICKUP_WINDOWS.map((w) => <option key={w}>{w}</option>)}</select></Field>
            </div>
          </Card>
        </div>

        <Card className="p-5 xl:sticky xl:top-24">
          <h3 className="font-display font-bold text-[16px] flex items-center gap-2 mb-4"><Calculator size={17} className="text-[#641E2B]" />Price</h3>
          {ready ? (
            <>
              <div className="text-[12px] text-[#81736D] mb-3">Chargeable weight <strong className="text-[#302421]">{price.chargeableWeight} kg</strong>{price.volumetricWeight > num(parcel.actualWeight) * (num(parcel.numPackages) || 1) ? " (by size)" : ""}</div>
              <div className="space-y-2 text-[12px]">
                {price.lines.map((l) => <div key={l.label} className="flex justify-between gap-3"><span className="text-[#81736D]">{l.label}</span><span className="font-bold">{formatINR(l.paise)}</span></div>)}
              </div>
              <div className="flex justify-between items-baseline border-t border-[#E8DED0] mt-3 pt-3"><span className="font-bold">Total</span><span className="font-display font-bold text-[26px] text-[#641E2B]">{formatINR(price.totalPaise)}</span></div>
              <div className="text-[12px] text-[#81736D] mt-1">Expected by {formatDate(expectedDelivery(parcel.pickupDate || todayIST(), price.days))}</div>
            </>
          ) : <p className="text-[12px] text-[#81736D]">Enter the weight and size to see the price.</p>}
          <ErrorNote message={error} className="mt-4" />
          <button type="submit" disabled={busy} className={btnPrimary + " w-full justify-center !py-3 mt-4"}>{busy ? "Booking…" : "Confirm booking"}</button>
        </Card>
      </form>
    </div>
  );
}
