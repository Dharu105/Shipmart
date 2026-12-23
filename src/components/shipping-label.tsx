"use client";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { formatDate, formatINR } from "@/lib/data";
import type { Shipment } from "@/lib/types";

const qrFor = (s: Shipment) => QRCode.toDataURL(s.trackingId, { margin: 0, width: 200 });
const esc = (v: unknown) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function labelHtml(s: Shipment, companyName: string, qr: string) {
  const party = (title: string, name: string, address: string, city: string, state: string, pin: string, phone: string) =>
    `<section><h2>${title}</h2><b>${esc(name)}</b><div>${esc(address)}</div><div>${esc(city)}, ${esc(state)} <b>${esc(pin)}</b></div><div>Ph: ${esc(phone)}</div></section>`;
  return `<!doctype html><html><head><meta charset="utf-8"><title>Label ${esc(s.trackingId)}</title><style>
@page{size:4in 6in;margin:0.15in}body{font:12px Arial,sans-serif;margin:0;color:#000}.label{border:2px solid #000;padding:12px;max-width:3.7in}
header,footer{display:flex;justify-content:space-between;align-items:center;gap:8px}section{border-top:1px solid #000;padding:8px 0;line-height:1.45}
h2{font-size:10px;text-transform:uppercase;margin:0 0 2px}.id{font:bold 18px monospace;letter-spacing:1px}.big{font-size:22px;font-weight:bold}</style></head><body>
<div class="label"><header><div><b>${esc(companyName)}</b><div>${esc(s.service)} · ${formatDate(s.createdAt)}</div></div><img src="${qr}" width="84" height="84" alt=""></header>
${party("Deliver to", s.receiverName, s.receiverAddress, s.receiverCity, s.receiverState, s.receiverPincode, s.receiverPhone)}
${party("From", s.senderName, s.senderAddress, s.senderCity, s.senderState, s.senderPincode, s.senderPhone)}
<section><footer><div>${esc(s.numPackages)} pkg · ${esc(s.chargeableWeight)} kg</div><div class="big">${s.codAmountPaise ? `COD ${esc(formatINR(s.codAmountPaise))}` : "PREPAID"}</div></footer></section>
<section style="text-align:center"><div class="id">${esc(s.trackingId)}</div></section></div></body></html>`;
}

/** Opens a print window. Returns false if the browser blocked the pop-up. */
export function printLabel(s: Shipment, companyName: string) {
  // The window must be opened during the click, before anything asynchronous.
  const win = window.open("", "_blank", "width=480,height=700");
  if (!win) return false;
  void qrFor(s).then((qr) => {
    win.document.write(labelHtml(s, companyName, qr));
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 250);
  });
  return true;
}

export function ShippingLabel({ shipment, companyName }: { shipment: Shipment; companyName: string }) {
  const [qr, setQr] = useState("");
  useEffect(() => {
    let live = true;
    void qrFor(shipment).then((url) => { if (live) setQr(url); });
    return () => { live = false; };
  }, [shipment]);
  return <iframe title="Shipping label" className="w-full h-[520px] bg-white rounded-xl border border-[#E8DED0]" sandbox="" srcDoc={qr ? labelHtml(shipment, companyName, qr) : ""} />;
}
