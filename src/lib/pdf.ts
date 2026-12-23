"use client";
import { formatDate, formatDateTime } from "./data";
import { isUnaltered, type Company, type Shipment, type ShipmentDetail } from "./types";

// The built-in PDF fonts have no rupee sign or Indic scripts.
const clean = (s: unknown) => String(s ?? "").replace(/₹/g, "Rs. ").replace(/→/g, "to").replace(/[^\x20-\x7E\xA0-\xFF\n–—’“”]/g, "?");
const money = (paise: number) => `Rs. ${(paise / 100).toLocaleString("en-IN", { minimumFractionDigits: 2 })}`;

async function newDoc(title: string, company: Company) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  let y = 52;
  const text = (value: string, x = 48, options: { size?: number; bold?: boolean; align?: "right"; width?: number; gray?: boolean } = {}) => {
    doc.setFont("helvetica", options.bold ? "bold" : "normal").setFontSize(options.size ?? 10).setTextColor(options.gray ? 120 : 30);
    const lines = doc.splitTextToSize(clean(value), options.width ?? 500) as string[];
    doc.text(lines, x, y, { align: options.align });
    return lines.length * (options.size ?? 10) * 1.35;
  };
  const line = (value: string, options?: Parameters<typeof text>[2]) => {
    if (y > 790) { doc.addPage(); y = 52; }
    y += text(value, 48, options);
  };
  const rule = () => { y += 4; doc.setDrawColor(210).line(48, y, 547, y); y += 18; };

  line(company.name, { size: 18, bold: true });
  const address = [company.address, company.city, company.state, company.pincode].filter(Boolean).join(", ");
  if (address) line(address, { gray: true });
  line([company.phone && `Phone ${company.phone}`, company.supportEmail, company.gstin && `GSTIN ${company.gstin}`].filter(Boolean).join("  ·  "), { gray: true });
  rule();
  line(title, { size: 14, bold: true });
  y += 6;

  const row = (label: string, value: string, bold = false) => {
    if (y > 790) { doc.addPage(); y = 52; }
    text(label, 48, { bold });
    text(value, 547, { bold, align: "right" });
    y += 16;
  };
  return { doc, line, row, rule, gap: (n: number) => { y += n; }, y: () => y };
}

export async function downloadInvoice(s: Shipment, company: Company) {
  const pdf = await newDoc("Shipment invoice", company);
  pdf.row("Tracking ID", s.trackingId, true);
  pdf.row("Booked on", formatDate(s.createdAt));
  pdf.row("Service", s.service);
  pdf.row("Chargeable weight", `${s.chargeableWeight} kg (${s.numPackages} package${s.numPackages > 1 ? "s" : ""})`);
  pdf.rule();
  pdf.line("From", { bold: true });
  pdf.line(`${s.senderName}, ${s.senderAddress}, ${s.senderCity}, ${s.senderState} ${s.senderPincode}. Phone ${s.senderPhone}`);
  pdf.gap(8);
  pdf.line("To", { bold: true });
  pdf.line(`${s.receiverName}, ${s.receiverAddress}, ${s.receiverCity}, ${s.receiverState} ${s.receiverPincode}. Phone ${s.receiverPhone}`);
  pdf.rule();
  for (const l of s.priceLines) pdf.row(l.label, money(l.paise));
  pdf.rule();
  pdf.row("Shipping total", money(s.totalPaise), true);
  if (s.codAmountPaise) pdf.row("Cash to collect on delivery", money(s.codAmountPaise), true);
  pdf.doc.save(`invoice-${s.trackingId}.pdf`);
}

export async function downloadCertificate(detail: ShipmentDetail, company: Company) {
  const { shipment: s, events, pod, integrity, fingerprint } = detail;
  const pdf = await newDoc("TrustProof delivery record", company);
  pdf.row("Tracking ID", s.trackingId, true);
  pdf.row("Status", s.status);
  pdf.row("Route", `${s.senderCity} to ${s.receiverCity}`);
  pdf.row("History check", isUnaltered(integrity) ? "Passed: no changes detected" : "FAILED: record was altered", true);
  pdf.line(`Record fingerprint (SHA-256): ${fingerprint}`, { size: 8, gray: true });
  pdf.rule();
  pdf.line("History", { bold: true });
  for (const e of events) {
    pdf.line(`${e.seq}. ${formatDateTime(e.occurredAt)} — ${e.message}${e.location ? ` (${e.location})` : ""}${e.actorName ? `, by ${e.actorName}` : ""}`);
    pdf.line(e.hash, { size: 7, gray: true });
  }
  if (pod) {
    pdf.rule();
    pdf.line("Proof of delivery", { bold: true });
    pdf.row("Received by", `${pod.recipientName} (${pod.relationship})`);
    pdf.row("Time", formatDateTime(pod.capturedAt));
    pdf.row("Delivery code verified", pod.otpVerified ? "Yes" : "No");
    if (pod.latitude !== null && pod.longitude !== null) pdf.row("Location", `${pod.latitude.toFixed(5)}, ${pod.longitude.toFixed(5)}`);
    if (pod.signature) {
      if (pdf.y() > 700) pdf.doc.addPage();
      pdf.line("Signature", { gray: true });
      pdf.doc.addImage(pod.signature, "PNG", 48, pdf.y(), 200, 66);
    }
  }
  pdf.doc.save(`trustproof-${s.trackingId}.pdf`);
}
