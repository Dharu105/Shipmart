"use client";
import { useState } from "react";
import { Download, Package, CheckCircle2, Target, Clock, IndianRupee, AlertTriangle, Gauge, TrendingUp } from "lucide-react";
import { useApi } from "@/lib/api-client";
import { formatDate, formatINR, statusColor, todayIST, toCsv, timeAgo } from "@/lib/data";
import type { Stats } from "@/lib/types";
import { useApp } from "./app-context";
import { AreaChart, DonutChart, HBar, WeeklyChart } from "./charts";
import { ShipmentDrawer } from "./shipment-drawer";
import { Badge, btnPrimary, Card, downloadFile, Empty, ErrorNote, inputCls, PageHead, Spinner, td, th, theadRow } from "./ui";

const RANGES = [{ days: 7, label: "Last 7 days" }, { days: 30, label: "Last 30 days" }, { days: 90, label: "Last 90 days" }, { days: 365, label: "Last 12 months" }];
const hours = (h: number | null) => (h === null ? "—" : h < 1 ? "< 1 h" : h < 48 ? `${h} h` : `${Math.round(h / 2.4) / 10} days`);
const percent = (v: number | null) => (v === null ? "—" : `${v}%`);
const dayLabel = (date: string) => new Date(`${date}T12:00:00+05:30`).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });

function RangeSelect({ days, onChange }: { days: number; onChange: (d: number) => void }) {
  return <select aria-label="Period" value={days} onChange={(e) => onChange(Number(e.target.value))} className={inputCls + " !w-auto"}>{RANGES.map((r) => <option key={r.days} value={r.days}>{r.label}</option>)}</select>;
}

export function IntelligenceView() {
  const { go } = useApp();
  const [days, setDays] = useState(30);
  const [selected, setSelected] = useState<string | null>(null);
  const { data: s, error, reload } = useApi<Stats>(`/api/stats?days=${days}`, { refreshMs: 60_000, keepPrevious: true });
  const slow = s?.lanes.filter((l) => l.onTimePct !== null && l.onTimePct < 90) ?? [];
  const insights = !s ? [] : [
    s.atRisk.length ? { tone: "#A4232E", title: `${s.atRisk.length} open shipment${s.atRisk.length > 1 ? "s" : ""} at risk`, text: "Late, failed, due today or without an update for 48 hours." } : { tone: "#256B45", title: "No shipments at risk", text: "Nothing open is late or stalled." },
    slow.length ? { tone: "#A46214", title: `${slow[0].origin} → ${slow[0].destination} is running late`, text: `Only ${slow[0].onTimePct}% of deliveries on this lane arrived on time.` } : { tone: "#256B45", title: "Lanes are on target", text: s.totals.delivered ? "Every busy lane is at 90% on-time or better." : "On-time rates appear after the first deliveries." },
    { tone: "#641E2B", title: s.totals.booked ? `${Math.round((s.totals.failed / s.totals.booked) * 100)}% failed or returned` : "No bookings in this period", text: `${s.totals.failed} of ${s.totals.booked} shipments booked in this period.` },
  ];

  return (
    <div className="anim-in">
      <PageHead title="Delivery Intelligence" sub="Risks and patterns worked out from your own shipment records" actions={<RangeSelect days={days} onChange={setDays} />} />
      <ErrorNote className="mb-4" message={error} onRetry={reload} />
      {!s ? !error && <Spinner /> : (
        <div className="space-y-5">
          <div className="grid md:grid-cols-3 gap-4">
            {insights.map((i) => <Card key={i.title} className="p-5"><div className="w-8 h-1.5 rounded-full mb-3" style={{ background: i.tone }} /><div className="font-display font-bold text-[16px]">{i.title}</div><p className="text-[12px] text-[#81736D] mt-1">{i.text}</p></Card>)}
          </div>
          <Card className="overflow-hidden">
            <h3 className="font-display font-bold text-[16px] px-5 py-4 border-b border-[#E8DED0] flex items-center gap-2"><AlertTriangle size={16} className="text-[#A46214]" /> At-risk shipments</h3>
            {!s.atRisk.length ? <Empty icon={CheckCircle2} title="Nothing at risk right now" /> : (
              <div className="overflow-x-auto max-h-[380px]"><table className="w-full text-[13px] min-w-[640px]">
                <thead><tr className={theadRow}>{["Tracking ID", "City", "Why", "Expected", "Last update", "Status"].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
                <tbody>{s.atRisk.map((r) => (
                  <tr key={r.id} className="border-b border-[#E8DED0]/60 hover:bg-[#F6ECEE]/55 cursor-pointer" onClick={() => setSelected(r.id)}>
                    <td className={td}><span className="mono text-[12px] font-bold text-[#641E2B]">{r.trackingId}</span></td><td className={td}>{r.city}</td><td className={td + " font-semibold"}>{r.reason}</td>
                    <td className={td + " whitespace-nowrap"}>{formatDate(r.expected)}</td><td className={td + " whitespace-nowrap text-[#81736D]"}>{timeAgo(r.lastEvent)}</td><td className={td}><Badge status={r.status} /></td>
                  </tr>
                ))}</tbody>
              </table></div>
            )}
          </Card>
          <div className="grid lg:grid-cols-2 gap-5 items-start">
            <Card className="overflow-hidden">
              <h3 className="font-display font-bold text-[16px] px-5 py-4 border-b border-[#E8DED0]">Busiest lanes</h3>
              {!s.lanes.length ? <Empty icon={TrendingUp} title="No data yet" /> : (
                <div className="overflow-x-auto"><table className="w-full text-[13px]">
                  <thead><tr className={theadRow}>{["Lane", "Parcels", "On-time", "Avg. time"].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
                  <tbody>{s.lanes.map((l) => <tr key={`${l.origin}-${l.destination}`} className="border-b border-[#E8DED0]/60"><td className={td + " font-semibold"}>{l.origin} → {l.destination}</td><td className={td}>{l.value}</td><td className={td + " font-bold"} style={{ color: l.onTimePct === null ? "#81736D" : l.onTimePct >= 90 ? "#256B45" : "#A46214" }}>{percent(l.onTimePct)}</td><td className={td}>{hours(l.avgHours)}</td></tr>)}</tbody>
                </table></div>
              )}
            </Card>
            <Card className="p-5">
              <h3 className="font-display font-bold text-[16px] mb-4">Top destination cities</h3>
              {!s.cities.length && <p className="text-[12px] text-[#81736D]">No data yet.</p>}
              <div className="space-y-3">{s.cities.map((c, i) => <HBar key={c.label} label={c.label} value={c.value} max={s.cities[0].value} color={["#641E2B", "#256B45", "#B8757D", "#A46214", "#49131F", "#7B2838"][i]} />)}</div>
              <button className="mt-5 text-[12px] font-bold text-[#641E2B] cursor-pointer" onClick={() => go("readiness")}>Check parcels waiting to go out →</button>
            </Card>
          </div>
        </div>
      )}
      {selected && <ShipmentDrawer id={selected} onClose={() => setSelected(null)} onChanged={reload} />}
    </div>
  );
}

export function ReportsView() {
  const { me, toast } = useApp();
  const [days, setDays] = useState(30);
  const { data: s, error, reload } = useApi<Stats>(`/api/stats?days=${days}`, { keepPrevious: true });

  const exportCsv = () => {
    if (!s) return;
    downloadFile(`shipsmart-report-${s.days}d-${todayIST()}.csv`, "\ufeff" + toCsv([
      [`${me.company.name}: last ${s.days} days, generated ${todayIST()}`],
      [],
      ["Booked", "Delivered", "On-time %", "Failed or returned", "Shipping revenue (INR)", "Average delivery hours", "COD collected (INR)", "COD pending (INR)"],
      [s.totals.booked, s.totals.delivered, s.totals.onTimePct, s.totals.failed, s.totals.revenuePaise / 100, s.totals.avgDeliveryHours, s.cod.collectedPaise / 100, s.cod.pendingPaise / 100],
      [],
      ["Date", "Booked", "Delivered", "Failed attempts", "Revenue (INR)"],
      ...s.daily.map((d) => [d.date, d.booked, d.delivered, d.failed, d.revenue / 100]),
      [],
      ["Service", "Shipments", "Revenue (INR)"],
      ...s.byService.map((x) => [x.label, x.value, x.revenue / 100]),
      [],
      ["Lane", "Shipments", "On-time %"],
      ...s.lanes.map((l) => [`${l.origin} - ${l.destination}`, l.value, l.onTimePct]),
      [],
      ["Driver", "Delivered (all time)", "Failed", "On-time %"],
      ...s.drivers.map((d) => [d.name, d.delivered, d.failed, d.onTimePct]),
      [],
      ["Hub", "City", "Parcels now", "Capacity", "Scans in period"],
      ...s.hubs.map((h) => [h.name, h.city, h.parcels, h.capacity, h.scans]),
    ]), "text/csv;charset=utf-8");
    toast("Report exported");
  };

  const kpis = s && [
    { l: "Booked", v: s.totals.booked.toLocaleString("en-IN"), i: Package, c: "#641E2B" },
    { l: "Delivered", v: s.totals.delivered.toLocaleString("en-IN"), i: CheckCircle2, c: "#256B45" },
    { l: "On-time", v: percent(s.totals.onTimePct), i: Target, c: "#49131F" },
    { l: "Avg. delivery", v: hours(s.totals.avgDeliveryHours), i: Clock, c: "#A46214" },
    { l: "Shipping revenue", v: formatINR(s.totals.revenuePaise), i: IndianRupee, c: "#256B45" },
    { l: "COD to collect", v: formatINR(s.cod.pendingPaise), i: Gauge, c: "#9E5E16" },
  ];

  return (
    <div className="anim-in">
      <PageHead title="Reports & Analytics" sub="Figures from your shipment records, in India time" actions={<><RangeSelect days={days} onChange={setDays} /><button className={btnPrimary} onClick={exportCsv} disabled={!s}><Download size={15} /> Export CSV</button></>} />
      <ErrorNote className="mb-4" message={error} onRetry={reload} />
      {!s || !kpis ? !error && <Spinner /> : (
        <div className="space-y-5">
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3.5">
            {kpis.map((k) => <Card key={k.l} className="p-4"><k.i size={16} style={{ color: k.c }} /><div className="font-display text-[21px] font-bold text-[#302421] mt-2 break-words">{k.v}</div><div className="text-[11px] font-bold text-[#81736D] uppercase tracking-wider">{k.l}</div></Card>)}
          </div>
          <div className="grid lg:grid-cols-2 gap-5">
            <Card className="p-5">
              <h3 className="font-display font-bold text-[16px]">Bookings per day</h3>
              <p className="text-[12px] text-[#81736D] mb-3">{dayLabel(s.daily[0].date)} to {dayLabel(s.daily[s.daily.length - 1].date)}</p>
              <AreaChart data={s.daily.map((d) => d.booked)} />
              <h3 className="font-display font-bold text-[16px] mt-5 mb-3">Last 7 days</h3>
              <WeeklyChart data={s.daily.slice(-7).map((d) => ({ day: dayLabel(d.date), shipments: d.booked, delivered: d.delivered, failed: d.failed }))} />
            </Card>
            <div className="space-y-5">
              <Card className="p-5"><h3 className="font-display font-bold text-[16px] mb-4">Status of shipments booked</h3><DonutChart data={s.byStatus.map((b) => ({ ...b, color: statusColor(b.label) }))} /></Card>
              <Card className="p-5">
                <h3 className="font-display font-bold text-[16px] mb-4">By service</h3>
                {!s.byService.length && <p className="text-[12px] text-[#81736D]">No data yet.</p>}
                <div className="space-y-3">{s.byService.map((x, i) => <div key={x.label}><HBar label={x.label} value={x.value} max={s.byService[0].value} color={["#641E2B", "#B8757D", "#A46214"][i]} /><div className="text-[11px] text-[#81736D] text-right">{formatINR(x.revenue)}</div></div>)}</div>
                <div className="mt-4 pt-3 border-t border-[#E8DED0] text-[12px] flex justify-between"><span className="text-[#81736D]">Cash on delivery collected in period</span><span className="font-bold text-[#256B45]">{formatINR(s.cod.collectedPaise)}</span></div>
              </Card>
            </div>
          </div>
          <div className="grid lg:grid-cols-2 gap-5 items-start">
            <Card className="overflow-hidden">
              <h3 className="font-display font-bold text-[16px] px-5 py-4 border-b border-[#E8DED0]">Driver performance <span className="text-[11px] font-medium text-[#81736D]">(all time)</span></h3>
              {!s.drivers.length ? <p className="p-5 text-[12px] text-[#81736D]">No drivers yet.</p> : (
                <div className="overflow-x-auto"><table className="w-full text-[13px]">
                  <thead><tr className={theadRow}>{["Driver", "Delivered", "Failed", "On-time", "Open"].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
                  <tbody>{[...s.drivers].sort((a, b) => b.delivered - a.delivered).map((d) => <tr key={d.id} className="border-b border-[#E8DED0]/60"><td className={td + " font-semibold"}>{d.name}</td><td className={td}>{d.delivered}</td><td className={td}>{d.failed}</td><td className={td}>{percent(d.onTimePct)}</td><td className={td}>{d.stops}</td></tr>)}</tbody>
                </table></div>
              )}
            </Card>
            <Card className="overflow-hidden">
              <h3 className="font-display font-bold text-[16px] px-5 py-4 border-b border-[#E8DED0]">Hub performance</h3>
              {!s.hubs.length ? <p className="p-5 text-[12px] text-[#81736D]">No hubs yet.</p> : (
                <div className="overflow-x-auto"><table className="w-full text-[13px]">
                  <thead><tr className={theadRow}>{["Hub", "Parcels now", "Used", "Scans in period"].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
                  <tbody>{s.hubs.map((h) => <tr key={h.name} className="border-b border-[#E8DED0]/60"><td className={td}><div className="font-semibold">{h.name}</div><div className="text-[11px] text-[#81736D]">{h.city}</div></td><td className={td}>{h.parcels}</td><td className={td}>{Math.round((h.parcels / h.capacity) * 100)}%</td><td className={td}>{h.scans}</td></tr>)}</tbody>
                </table></div>
              )}
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
