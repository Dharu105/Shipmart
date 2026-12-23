"use client";
import { useState } from "react";
import { Upload, Download, FileSpreadsheet, CheckCircle2, AlertTriangle } from "lucide-react";
import Papa from "papaparse";
import { api, useApi } from "@/lib/api-client";
import { INDIAN_STATES, PICKUP_WINDOWS, SERVICES, formatDateTime, toCsv, todayIST } from "@/lib/data";
import { useApp } from "./app-context";
import { btnGhost, btnPrimary, Card, downloadFile, Empty, ErrorNote, PageHead, Spinner, td, th, theadRow } from "./ui";

const PARTY = ["name", "phone", "email", "address", "city", "state", "pincode"] as const;
const COLUMNS = [
  ...PARTY.map((k) => `receiver_${k}`), "description", "weight_kg", "length_cm", "width_cm", "height_cm", "packages",
  "service", "payment_mode", "cod_amount", "pickup_date", "pickup_window", ...PARTY.map((k) => `sender_${k}`),
];
type Cell = string | number | boolean | Date | null | undefined;
type Report = { errors: { row: number; error: string }[]; valid: number };
type History = { id: string; fileName: string; totalRows: number; importedRows: number; failedRows: number; createdByName: string | null; createdAt: string };

const match = <T extends string>(options: readonly T[], value: string) => options.find((o) => o.toLowerCase() === value.toLowerCase()) ?? value;

/** Accepts YYYY-MM-DD, DD-MM-YYYY, DD/MM/YYYY and real spreadsheet dates. */
function isoDate(v: Cell) {
  // The spreadsheet reader returns dates as midnight UTC.
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  const s = String(v ?? "").trim();
  const dmy = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  return dmy ? `${dmy[3]}-${dmy[2].padStart(2, "0")}-${dmy[1].padStart(2, "0")}` : s;
}

export function BulkView() {
  const { me, go, toast } = useApp();
  const [file, setFile] = useState<{ name: string; rows: unknown[] } | null>(null);
  const [report, setReport] = useState<Report | null>(null);
  const [result, setResult] = useState<{ created: { trackingId: string }[]; errors: Report["errors"] } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const history = useApi<History[]>("/api/shipments/bulk");

  const template = () => {
    const c = me.company;
    const sample = ["Asha Verma", "9876543210", "", "14 MG Road, Indiranagar", "Bengaluru", "Karnataka", "560038", "Books", 1.5, 30, 20, 10, 1, "Standard", "Prepaid", "", todayIST(1), PICKUP_WINDOWS[0],
      c.name, c.phone, c.supportEmail, c.address, c.city, c.state, c.pincode];
    downloadFile("shipsmart-bulk-template.csv", "\ufeff" + toCsv([COLUMNS, sample]), "text/csv;charset=utf-8");
  };

  /** Turns spreadsheet rows into booking requests. Blank sender columns use the company address. */
  const toBookings = (table: Cell[][]) => {
    const headers = (table[0] ?? []).map((h) => String(h ?? "").trim().toLowerCase().replace(/[\s-]+/g, "_"));
    const missing = ["receiver_name", "receiver_phone", "receiver_address", "receiver_city", "receiver_state", "receiver_pincode", "weight_kg"].filter((h) => !headers.includes(h));
    if (missing.length) throw new Error(`Missing columns: ${missing.join(", ")}. Download the template to see the layout.`);
    const c = me.company;
    const home: Record<string, string> = { name: c.name, phone: c.phone ?? "", email: c.supportEmail ?? "", address: c.address ?? "", city: c.city ?? "", state: c.state ?? "", pincode: c.pincode ?? "" };
    return table.slice(1).filter((r) => r.some((v) => String(v ?? "").trim())).map((r) => {
      const get = (k: string) => String(r[headers.indexOf(k)] ?? "").trim();
      const party = (prefix: "sender" | "receiver") => {
        const own = prefix === "sender" && !get("sender_name") && !get("sender_address");
        const value = (k: string) => (own ? home[k] : get(`${prefix}_${k}`));
        return { ...Object.fromEntries(PARTY.map((k) => [k, value(k)])), state: match(INDIAN_STATES, value("state")) };
      };
      const window = get("pickup_window");
      return {
        sender: party("sender"), receiver: party("receiver"),
        description: get("description") || "Parcel",
        actualWeight: get("weight_kg"), lengthCm: get("length_cm") || 10, widthCm: get("width_cm") || 10, heightCm: get("height_cm") || 10,
        numPackages: get("packages") || 1,
        service: match(SERVICES, get("service") || "Standard"),
        paymentMode: get("payment_mode").toLowerCase() === "cod" ? "COD" : get("payment_mode").toLowerCase() === "prepaid" || !get("payment_mode") ? "Prepaid" : get("payment_mode"),
        codAmount: get("cod_amount") || 0,
        pickupDate: isoDate(r[headers.indexOf("pickup_date")]) || todayIST(),
        pickupWindow: PICKUP_WINDOWS.find((w) => w === window) ?? PICKUP_WINDOWS[0],
      };
    });
  };

  const choose = async (picked: File | undefined) => {
    if (!picked) return;
    setError(""); setReport(null); setResult(null); setFile(null); setBusy(true);
    try {
      if (picked.size > 5_000_000) throw new Error("The file is larger than 5 MB.");
      let table: Cell[][];
      if (/\.xlsx$/i.test(picked.name)) {
        const { readSheet } = await import("read-excel-file/browser");
        table = (await readSheet(picked)) as Cell[][];
      } else if (/\.csv$/i.test(picked.name)) {
        table = Papa.parse<string[]>((await picked.text()).replace(/^\ufeff/, ""), { skipEmptyLines: "greedy" }).data;
      } else throw new Error("Choose a .csv or .xlsx file.");
      const rows = toBookings(table);
      if (!rows.length) throw new Error("The file has no data rows.");
      setReport(await api<Report>("/api/shipments/bulk", { body: { fileName: picked.name, rows, validateOnly: true } }));
      setFile({ name: picked.name, rows });
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  };

  const importRows = async () => {
    if (!file) return;
    setBusy(true); setError("");
    try {
      const r = await api<NonNullable<typeof result>>("/api/shipments/bulk", { body: { fileName: file.name, rows: file.rows } });
      setResult(r); setFile(null); setReport(null);
      toast(`Booked ${r.created.length} shipment${r.created.length === 1 ? "" : "s"}`);
      history.reload();
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  };

  const errorList = (errors: Report["errors"]) => (
    <ul className="mt-3 max-h-56 overflow-y-auto space-y-1 text-[12px]">
      {errors.map((e) => <li key={e.row} className="flex gap-2"><span className="mono font-bold text-[#A4232E] shrink-0">Row {e.row + 2}</span><span>{e.error}</span></li>)}
    </ul>
  );

  return (
    <div className="anim-in">
      <PageHead title="Bulk Upload" sub="Book up to 500 shipments from a CSV or Excel file" actions={<button className={btnGhost} onClick={template}><Download size={15} /> Download template</button>} />
      <Card className="p-5 mb-5">
        <label onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); void choose(e.dataTransfer.files[0]); }}
          className="flex flex-col items-center justify-center text-center border-2 border-dashed border-[#B8757D]/60 rounded-2xl p-10 cursor-pointer hover:bg-[#F6ECEE]/40 transition">
          <Upload size={28} className="text-[#641E2B]" />
          <div className="font-bold mt-2">Drop a .csv or .xlsx file here, or click to choose</div>
          <div className="text-[12px] text-[#81736D] mt-1">Every row is checked before anything is booked. Empty sender columns use your company address. No confirmation emails are sent for bulk bookings.</div>
          <input type="file" accept=".csv,.xlsx" className="sr-only" onChange={(e) => { void choose(e.target.files?.[0]); e.target.value = ""; }} />
        </label>
        {busy && <Spinner label="Working…" />}
        <ErrorNote message={error} className="mt-4" />
        {file && report && !busy && (
          <div className="mt-4 bg-[#F8F3E9] rounded-2xl p-4 border border-[#E8DED0]">
            <div className="flex flex-wrap items-center gap-3">
              <FileSpreadsheet size={20} className="text-[#641E2B]" />
              <div className="flex-1 min-w-[180px]"><div className="font-bold text-[13px]">{file.name}</div><div className="text-[12px] text-[#81736D]">{report.valid} ready · {report.errors.length} with errors</div></div>
              <button className={btnPrimary} disabled={!report.valid} onClick={importRows}>Book {report.valid} shipment{report.valid === 1 ? "" : "s"}</button>
            </div>
            {report.errors.length > 0 && errorList(report.errors)}
          </div>
        )}
        {result && (
          <div className="mt-4 bg-[#E7F3EC] rounded-2xl p-4 text-[13px]">
            <div className="font-bold text-[#256B45] flex items-center gap-2"><CheckCircle2 size={17} /> Booked {result.created.length} shipment{result.created.length === 1 ? "" : "s"}</div>
            <button className="text-[12px] font-bold text-[#641E2B] mt-2 cursor-pointer" onClick={() => go("shipments")}>View shipments</button>
            {result.errors.length > 0 && <div className="mt-3"><div className="font-bold text-[#A4232E] flex items-center gap-2"><AlertTriangle size={15} /> {result.errors.length} row{result.errors.length === 1 ? " was" : "s were"} skipped</div>{errorList(result.errors)}</div>}
          </div>
        )}
      </Card>
      <Card className="overflow-hidden">
        <h3 className="font-display font-bold text-[16px] p-5 pb-3">Upload history</h3>
        <ErrorNote message={history.error} onRetry={history.reload} className="m-4" />
        {!history.data ? <Spinner /> : !history.data.length ? <Empty icon={FileSpreadsheet} title="No uploads yet" /> : (
          <div className="overflow-x-auto"><table className="w-full text-[13px] min-w-[560px]">
            <thead><tr className={theadRow}>{["File", "Uploaded", "By", "Rows", "Booked", "Skipped"].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
            <tbody>{history.data.map((h) => <tr key={h.id} className="border-b border-[#E8DED0]/60"><td className={td + " font-semibold"}>{h.fileName}</td><td className={td}>{formatDateTime(h.createdAt)}</td><td className={td}>{h.createdByName}</td><td className={td}>{h.totalRows}</td><td className={td + " font-bold text-[#256B45]"}>{h.importedRows}</td><td className={td + " font-bold text-[#A4232E]"}>{h.failedRows}</td></tr>)}</tbody>
          </table></div>
        )}
      </Card>
    </div>
  );
}
