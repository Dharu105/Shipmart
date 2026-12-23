"use client";
import { useState } from "react";
import { AlertTriangle, Download, CheckCircle2, Search as SearchIcon, Undo2 } from "lucide-react";
import { api, useApi } from "@/lib/api-client";
import { EXCEPTION_STATUSES, formatDateTime, timeAgo, todayIST, toCsv } from "@/lib/data";
import type { ExceptionRow } from "@/lib/types";
import { useApp } from "./app-context";
import { ExceptionForm, ShipmentDrawer } from "./shipment-drawer";
import { Badge, btnGhost, btnPrimary, Card, downloadFile, Empty, ErrorNote, inputCls, Modal, PageHead, Spinner } from "./ui";

const SEVERITY: Record<string, string> = { Critical: "bg-[#A4232E] text-white", High: "bg-[#FBE8EA] text-[#A4232E]", Medium: "bg-[#FBF0DD] text-[#9E5E16]", Low: "bg-[#F3ECE0] text-[#81736D]" };

export function ExceptionsView() {
  const { toast } = useApp();
  const { data, error, reload } = useApi<ExceptionRow[]>("/api/exceptions", { refreshMs: 45_000 });
  const [filter, setFilter] = useState("Active");
  const [reporting, setReporting] = useState(false);
  const [resolving, setResolving] = useState<string | null>(null);
  const [resolution, setResolution] = useState("");
  const [busy, setBusy] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [now] = useState(() => Date.now());

  const items = data ?? [];
  const overdue = (x: ExceptionRow) => x.status !== "Resolved" && new Date(x.dueAt).getTime() < now;
  const rows = items.filter((x) => filter === "All" || (filter === "Active" ? x.status !== "Resolved" : filter === "Overdue" ? overdue(x) : x.status === filter));

  const run = async (work: () => Promise<unknown>, message: string) => {
    setBusy(true);
    try {
      await work();
      toast(message);
      setReporting(false); setResolving(null); setResolution("");
      reload();
    } catch (e) {
      toast((e as Error).message, "error");
    }
    setBusy(false);
  };
  const update = (id: string, status: string, note?: string) => run(() => api(`/api/exceptions/${id}`, { method: "PATCH", body: { status, resolution: note } }), `Marked ${status.toLowerCase()}`);
  const exportCsv = () => downloadFile(`exceptions-${todayIST()}.csv`, "\ufeff" + toCsv([
    ["Tracking ID", "Category", "Severity", "Status", "Description", "Raised by", "Raised at", "Due", "Resolved at", "Resolution", "From", "To"],
    ...rows.map((x) => [x.trackingId, x.category, x.severity, x.status, x.description, x.raisedByName, formatDateTime(x.createdAt), formatDateTime(x.dueAt), x.resolvedAt ? formatDateTime(x.resolvedAt) : "", x.resolution, x.senderCity, x.receiverCity]),
  ]), "text/csv;charset=utf-8");

  return (
    <div className="anim-in">
      <PageHead title="Exceptions & Returns" sub={data ? `${items.filter((i) => i.status !== "Resolved").length} open · resolution targets: Critical 4h, High 12h, Medium 24h, Low 72h` : "Problems that need a person"}
        actions={<><button className={btnGhost} onClick={exportCsv} disabled={!rows.length}><Download size={15} /> Export CSV</button><button className={btnPrimary} onClick={() => setReporting(true)}><AlertTriangle size={15} /> Report Exception</button></>} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 mb-5">
        {[{ l: "Open", v: items.filter((i) => i.status === "Open").length, c: "#A46214" }, { l: "Investigating", v: items.filter((i) => i.status === "Investigating").length, c: "#641E2B" }, { l: "Overdue", v: items.filter(overdue).length, c: "#A4232E" }, { l: "Resolved", v: items.filter((i) => i.status === "Resolved").length, c: "#256B45" }].map((c) => (
          <Card key={c.l} className="p-4"><div className="text-[11px] font-bold text-[#81736D] uppercase tracking-wider">{c.l}</div><div className="font-display text-[24px] font-bold mt-1" style={{ color: c.c }}>{data ? c.v : "…"}</div></Card>
        ))}
      </div>
      <div className="flex gap-1.5 flex-wrap mb-4">
        {["Active", "Overdue", ...EXCEPTION_STATUSES, "All"].map((f) => <button key={f} onClick={() => setFilter(f)} className={`px-3 py-1.5 rounded-full text-[11px] font-bold cursor-pointer ${filter === f ? "bg-[#49131F] text-[#F8F3E9]" : "bg-[#F3ECE0] text-[#81736D] hover:text-[#302421]"}`}>{f}</button>)}
      </div>
      <ErrorNote className="mb-4" message={error} onRetry={reload} />
      {!data ? !error && <Spinner /> : !rows.length ? (
        <Card><Empty icon={items.length ? SearchIcon : CheckCircle2} title={items.length ? "Nothing in this group" : "No exceptions"} text={items.length ? undefined : "Failed deliveries and courier problems are listed here automatically."} /></Card>
      ) : (
        <div className="space-y-3">
          {rows.map((x) => (
            <Card key={x.id} className={`p-5 hover:border-[#B8757D]/60 transition ${overdue(x) ? "!border-[#A4232E]/40" : ""}`}>
              <div className="flex flex-wrap items-start gap-4">
                <div className="flex-1 min-w-[240px]">
                  <div className="flex flex-wrap items-center gap-2"><span className={`text-[10px] font-bold uppercase rounded-full px-2 py-0.5 ${SEVERITY[x.severity]}`}>{x.severity}</span><span className="font-bold text-[14px]">{x.category}</span><button className="mono text-[12px] font-bold text-[#641E2B] cursor-pointer" onClick={() => setSelected(x.shipmentId)}>{x.trackingId}</button><Badge status={x.shipmentStatus} /></div>
                  <p className="text-[13px] mt-1.5">{x.description}</p>
                  <div className="text-[11px] text-[#81736D] mt-1">{x.senderCity} → {x.receiverCity} · raised {timeAgo(x.createdAt)}{x.raisedByName ? ` by ${x.raisedByName}` : ""} · {x.resolvedAt ? `resolved ${formatDateTime(x.resolvedAt)}` : <span className={overdue(x) ? "text-[#A4232E] font-bold" : ""}>due {formatDateTime(x.dueAt)}</span>}</div>
                  {x.resolution && <div className="text-[12px] text-[#256B45] font-semibold mt-1.5">Resolution: {x.resolution}</div>}
                </div>
                <div className="flex gap-2 flex-wrap">
                  {x.status === "Open" && <button className={btnGhost} disabled={busy} onClick={() => update(x.id, "Investigating")}>Investigate</button>}
                  {x.status !== "Resolved" ? <button className={btnPrimary} onClick={() => { setResolving(x.id); setResolution(""); }}><CheckCircle2 size={14} /> Resolve</button>
                    : <button className={btnGhost} disabled={busy} onClick={() => update(x.id, "Open")}><Undo2 size={14} /> Reopen</button>}
                </div>
              </div>
              {resolving === x.id && (
                <form className="mt-3 flex gap-2 flex-wrap" onSubmit={(e) => { e.preventDefault(); void update(x.id, "Resolved", resolution); }}>
                  <input className={inputCls + " flex-1 min-w-[220px]"} value={resolution} onChange={(e) => setResolution(e.target.value)} placeholder="What was done?" maxLength={500} required autoFocus />
                  <button className={btnPrimary} disabled={busy}>Save</button><button type="button" className={btnGhost} onClick={() => setResolving(null)}>Cancel</button>
                </form>
              )}
            </Card>
          ))}
        </div>
      )}
      {reporting && <Modal title="Report an exception" onClose={() => setReporting(false)}><ExceptionForm busy={busy} onCancel={() => setReporting(false)} onSave={(body) => run(() => api("/api/exceptions", { body }), "Exception reported")} /></Modal>}
      {selected && <ShipmentDrawer id={selected} onClose={() => setSelected(null)} onChanged={reload} />}
    </div>
  );
}
