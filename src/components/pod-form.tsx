"use client";
import { useRef, useState, type FormEvent, type PointerEvent } from "react";
import { Camera, Eraser, LocateFixed, CheckCircle2 } from "lucide-react";
import { api } from "@/lib/api-client";
import { formatINR } from "@/lib/data";
import type { Shipment } from "@/lib/types";
import { useApp } from "./app-context";
import { btnGhost, btnPrimary, ErrorNote, Field, inputCls, labelCls } from "./ui";

/** Shrinks a camera photo so it uploads quickly on mobile data. */
async function compress(file: File) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1000 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.72);
}

export function PodForm({ shipment, onDone }: { shipment: Shipment; onDone: () => void }) {
  const { me, toast } = useApp();
  const isDriver = me.role === "driver";
  const codeApplies = me.company.prefs.requireDeliveryOtp && !!shipment.receiverEmail;
  const [recipientName, setName] = useState(shipment.receiverName);
  const [relationship, setRelationship] = useState("Self");
  const [code, setCode] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [gps, setGps] = useState<{ latitude: number; longitude: number; accuracy: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [codCollected, setCod] = useState(false);
  const [signed, setSigned] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);

  const point = (e: PointerEvent<HTMLCanvasElement>) => {
    const c = e.currentTarget, r = c.getBoundingClientRect();
    return [(e.clientX - r.left) * (c.width / r.width), (e.clientY - r.top) * (c.height / r.height)] as const;
  };
  const start = (e: PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawing.current = true;
    const ctx = e.currentTarget.getContext("2d")!;
    ctx.lineWidth = 2.5; ctx.lineCap = "round"; ctx.strokeStyle = "#302421";
    ctx.beginPath(); ctx.moveTo(...point(e));
  };
  const move = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return;
    const ctx = e.currentTarget.getContext("2d")!;
    ctx.lineTo(...point(e)); ctx.stroke();
    if (!signed) setSigned(true);
  };
  const clear = () => {
    const c = canvas.current!;
    c.getContext("2d")!.clearRect(0, 0, c.width, c.height);
    setSigned(false);
  };

  const locate = () => {
    if (!navigator.geolocation) return setError("This device can't provide a location.");
    setLocating(true); setError("");
    navigator.geolocation.getCurrentPosition(
      (p) => { setGps({ latitude: p.coords.latitude, longitude: p.coords.longitude, accuracy: p.coords.accuracy }); setLocating(false); },
      () => { setError("Location wasn't shared. You can still complete the delivery."); setLocating(false); },
      { enableHighAccuracy: true, timeout: 15_000 },
    );
  };

  const resend = () => api(`/api/shipments/${shipment.id}/delivery-code`, { method: "POST" })
    .then(() => toast(`Delivery code sent to ${shipment.receiverEmail}`), (e: Error) => setError(e.message));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      await api(`/api/shipments/${shipment.id}/pod`, {
        body: { recipientName, relationship, code, photo, codCollected, signature: signed ? canvas.current!.toDataURL("image/png") : null, ...gps },
      });
      toast(`${shipment.trackingId} delivered`);
      onDone();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3.5">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Received by"><input className={inputCls} value={recipientName} onChange={(e) => setName(e.target.value)} required /></Field>
        <Field label="Relationship">
          <select className={inputCls} value={relationship} onChange={(e) => setRelationship(e.target.value)}>
            {["Self", "Family member", "Neighbour", "Security guard", "Office reception", "Other"].map((r) => <option key={r}>{r}</option>)}
          </select>
        </Field>
      </div>

      {codeApplies && (
        <Field label={`Delivery code${isDriver ? "" : " (optional for office staff)"}`} hint={<>Emailed to the receiver. <button type="button" onClick={resend} className="font-bold text-[#641E2B] cursor-pointer">Send again</button></>}>
          <input className={inputCls + " mono tracking-[0.3em]"} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" placeholder="6 digits" />
        </Field>
      )}

      <div>
        <div className="flex justify-between items-center"><span className={labelCls}>Signature{isDriver ? "" : " (optional)"}</span>
          <button type="button" onClick={clear} className="text-[11px] font-bold text-[#641E2B] inline-flex items-center gap-1 cursor-pointer"><Eraser size={12} />Clear</button></div>
        <canvas ref={canvas} width={600} height={200} onPointerDown={start} onPointerMove={move} onPointerUp={() => (drawing.current = false)} onPointerCancel={() => (drawing.current = false)}
          aria-label="Signature pad" className="w-full h-[130px] bg-white border border-dashed border-[#B8757D] rounded-xl touch-none cursor-crosshair" />
      </div>

      <div className="flex flex-wrap gap-2 items-center">
        <label className={btnGhost}>
          <Camera size={15} /> {photo ? "Retake photo" : `Delivery photo${me.company.prefs.requirePodPhoto ? " (required)" : ""}`}
          <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={async (e) => {
            const file = e.target.files?.[0];
            if (file) setPhoto(await compress(file).catch(() => { setError("That photo couldn't be read."); return null; }));
          }} />
        </label>
        <button type="button" className={btnGhost} onClick={locate} disabled={locating}><LocateFixed size={15} /> {gps ? "Location added" : locating ? "Locating…" : "Add location"}</button>
        {(photo || gps) && <span className="text-[12px] text-[#256B45] font-semibold inline-flex items-center gap-1"><CheckCircle2 size={13} />{[photo && "Photo", gps && `GPS ±${Math.round(gps.accuracy)} m`].filter(Boolean).join(" · ")}</span>}
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element -- local preview of a data URL */}
      {photo && <img src={photo} alt="Delivery photo preview" className="max-h-40 rounded-xl border border-[#E8DED0]" />}

      {shipment.codAmountPaise > 0 && (
        <label className="flex items-center gap-2.5 bg-[#FBF0DD] border border-[#9E5E16]/25 rounded-xl px-3.5 py-3 text-[13px] font-bold text-[#9E5E16]">
          <input type="checkbox" checked={codCollected} onChange={(e) => setCod(e.target.checked)} className="w-4 h-4 accent-[#641E2B]" />
          I collected {formatINR(shipment.codAmountPaise)} in cash
        </label>
      )}
      <ErrorNote message={error} />
      <button type="submit" disabled={busy} className={btnPrimary + " w-full justify-center !py-3"}>{busy ? "Saving…" : "Mark delivered"}</button>
    </form>
  );
}
