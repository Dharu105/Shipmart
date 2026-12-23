"use client";
import { useState } from "react";
import { Package, Truck, CheckCircle2, Clock, XCircle, Timer, ArrowUpRight, ArrowDownRight, PlusCircle, Upload, MapPin, FileText, ChevronRight, Activity, AlertTriangle, Sparkles, ShieldCheck, Smartphone, Gauge } from "lucide-react";
import { useApi } from "@/lib/api-client";
import { formatDate, statusColor, timeAgo } from "@/lib/data";
import type { Driver, ShipmentList, Stats } from "@/lib/types";
import type { View } from "./app-context";
import { useApp } from "./app-context";
import { WeeklyChart, DonutChart, AreaChart, Sparkline, HBar } from "./charts";
import { ShipmentDrawer } from "./shipment-drawer";
import { Card, Badge, Empty, ErrorNote } from "./ui";

const weekday = (date: string) => new Date(`${date}T12:00:00+05:30`).toLocaleDateString("en-IN", { weekday: "short", timeZone: "Asia/Kolkata" });
const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);

/** This week against the week before; nothing when there is no earlier week to compare. */
const change = (series: number[]) => {
  const now = sum(series.slice(-7)), before = sum(series.slice(-14, -7));
  return before ? Math.round(((now - before) / before) * 100) : null;
};

export function Overview() {
  const { me, go } = useApp();
  const [selected, setSelected] = useState<string | null>(null);
  const stats = useApi<Stats>("/api/stats?days=30", { refreshMs: 60_000 });
  const recent = useApi<ShipmentList>("/api/shipments?pageSize=6", { refreshMs: 60_000 });
  const fleet = useApi<Driver[]>("/api/drivers", { refreshMs: 60_000 });
  const s = stats.data;
  const counts = recent.data?.counts ?? {};
  const all = sum(Object.values(counts));
  const open = all - (counts["Delivered"] ?? 0) - (counts["Returned"] ?? 0) - (counts["Cancelled"] ?? 0);
  const booked = s?.daily.map((d) => d.booked) ?? [];
  const delivered = s?.daily.map((d) => d.delivered) ?? [];
  const failed = s?.daily.map((d) => d.failed) ?? [];
  const onDelivery = fleet.data?.filter((d) => d.status === "On Delivery").length ?? 0;
  const attention = s?.atRisk.length ?? 0;
  const value = (n: number) => (recent.data ? n.toLocaleString("en-IN") : "…");

  const kpis = [
    { label: "Total Shipments", value: value(all), icon: Package, color: "#641E2B", bg: "#F4E7E9", spark: booked, delta: change(booked), good: "up", view: "shipments" as View },
    { label: "Active Shipments", value: value(open), icon: Truck, color: "#7B2838", bg: "#F6E9EC", view: "shipments" as View },
    { label: "Delivered", value: value(counts["Delivered"] ?? 0), icon: CheckCircle2, color: "#256B45", bg: "#E7F3EC", spark: delivered, delta: change(delivered), good: "up", view: "reports" as View },
    { label: "Awaiting Pickup", value: value(counts["Booked"] ?? 0), icon: Clock, color: "#A46214", bg: "#FBF0DD", view: "dispatch" as View },
    { label: "Delivery Failed", value: value(counts["Delivery Failed"] ?? 0), icon: XCircle, color: "#A4232E", bg: "#FBE8EA", spark: failed, delta: change(failed), good: "down", view: "exceptions" as View },
    { label: "On-Time Rate (30 days)", value: s ? (s.totals.onTimePct === null ? "—" : `${s.totals.onTimePct}%`) : "…", icon: Timer, color: "#49131F", bg: "#EFE4E6", view: "reports" as View },
  ];

  const headline = !recent.data ? "Loading your operations…"
    : !all ? "Let's book your first shipment"
    : attention ? `${attention} shipment${attention > 1 ? "s" : ""} need${attention > 1 ? "" : "s"} attention`
    : "Everything is on schedule";

  return (
    <div className="anim-in">
      <div className="relative overflow-hidden bg-gradient-to-br from-[#49131F] via-[#591725] to-[#641E2B] border border-[#B8757D]/30 rounded-2xl p-6 sm:p-7 text-[#F8F3E9] flex flex-wrap items-center justify-between gap-4 mb-6 shadow-[0_12px_32px_rgba(73,19,31,0.18)]">
        <div className="absolute -right-12 -top-12 w-56 h-56 rounded-full bg-[#B8757D]/15 blur-2xl pointer-events-none" />
        <div className="relative">
          <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#E6C5C9]">Operations Command · Welcome back, {me.user.name.split(" ")[0]}</div>
          <h1 className="font-display text-2xl sm:text-[30px] font-bold text-[#FFFDF8] mt-1.5 leading-tight">{headline}</h1>
          <p className="text-[13px] text-[#F8F3E9]/85 mt-1.5 font-medium">
            {fleet.data && s ? `${onDelivery} of ${fleet.data.length} drivers on delivery · ${s.hubs.length} hub${s.hubs.length === 1 ? "" : "s"} · ${s.exceptions.open} open exception${s.exceptions.open === 1 ? "" : "s"}` : " "}
          </p>
        </div>
        <div className="relative flex gap-2.5 flex-wrap">
          <button onClick={() => go("book")} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FFFDF8] text-[#49131F] text-[13px] font-bold hover:bg-[#F8F3E9] shadow-sm transition-all cursor-pointer"><PlusCircle size={16} /> Book Shipment</button>
          <button onClick={() => go("tracking")} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#641E2B]/70 border border-[#B8757D]/50 text-[#FFFDF8] text-[13px] font-semibold hover:bg-[#7A2736] transition-all cursor-pointer"><MapPin size={16} /> Track a parcel</button>
        </div>
      </div>

      <ErrorNote className="mb-4" message={stats.error || recent.error} onRetry={() => { stats.reload(); recent.reload(); }} />

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3.5 mb-6">
        {kpis.map((k) => {
          const Icon = k.icon;
          const good = k.delta == null || k.delta === 0 ? null : (k.delta > 0) === (k.good === "up");
          return (
            <button key={k.label} type="button" onClick={() => go(k.view)} className="text-left cursor-pointer">
              <Card className="p-4 h-full hover:-translate-y-0.5 hover:shadow-[0_10px_24px_rgba(73,19,31,0.09)] hover:border-[#B8757D]/55 transition-all duration-200 group">
                <div className="flex items-start justify-between">
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center border border-black/5" style={{ background: k.bg, color: k.color }}><Icon size={17} /></div>
                  {k.delta != null && (
                    <span title="Last 7 days compared with the 7 before" className={`inline-flex items-center gap-0.5 text-[11px] font-bold ${good === false ? "text-[#A4232E]" : "text-[#256B45]"}`}>{k.delta >= 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}{Math.abs(k.delta)}%</span>
                  )}
                </div>
                <div className="font-display text-[24px] font-bold text-[#302421] mt-3 leading-none">{k.value}</div>
                <div className="text-[11px] font-semibold text-[#81736D] mt-1.5">{k.label}</div>
                <div className="mt-2.5 opacity-75 group-hover:opacity-100 transition-opacity"><Sparkline data={k.spark?.slice(-14) ?? []} color={k.color} /></div>
              </Card>
            </button>
          );
        })}
      </div>

      <div className="grid lg:grid-cols-3 gap-5 mb-6">
        <Card className="lg:col-span-2 p-5 sm:p-6">
          <h3 className="font-display font-bold text-[17px] text-[#302421]">Weekly Shipment Trends</h3>
          <p className="text-[12px] text-[#81736D] mt-0.5 mb-4">Booked vs delivered · Last 7 days</p>
          <WeeklyChart data={s?.daily.slice(-7).map((d) => ({ day: weekday(d.date), shipments: d.booked, delivered: d.delivered, failed: d.failed }))} />
        </Card>
        <Card className="p-5 sm:p-6">
          <h3 className="font-display font-bold text-[17px] text-[#302421]">Delivery Status Distribution</h3>
          <p className="text-[12px] text-[#81736D] mt-0.5 mb-4">Shipments booked in the last 30 days</p>
          <DonutChart data={s?.byStatus.map((b) => ({ ...b, color: statusColor(b.label) }))} />
          <div className="mt-5 pt-4 border-t border-[#E8DED0] flex items-center justify-between text-[12px]"><span className="text-[#81736D] font-medium">Avg. delivery time</span><span className="font-bold text-[#302421]">{s?.totals.avgDeliveryHours == null ? "—" : s.totals.avgDeliveryHours < 1 ? "Under an hour" : s.totals.avgDeliveryHours < 48 ? `${s.totals.avgDeliveryHours} hours` : `${Math.round(s.totals.avgDeliveryHours / 2.4) / 10} days`}</span></div>
        </Card>
      </div>

      <div className="grid lg:grid-cols-3 gap-5 mb-6">
        <Card className="p-5 sm:p-6">
          <h3 className="font-display font-bold text-[17px] text-[#302421]">Shipment Volume</h3>
          <p className="text-[12px] text-[#81736D] mt-0.5 mb-3">Bookings per day · Last 14 days</p>
          <AreaChart data={booked.slice(-14)} />
          <div className="grid grid-cols-3 gap-2.5 mt-3 text-center">
            {[[s ? Math.max(0, ...booked) : "—", "Peak day"], [s ? Math.round((sum(booked) / booked.length) * 10) / 10 : "—", "Avg / day"], [s ? sum(booked) : "—", "In 30 days"]].map(([v, l]) => (
              <div key={l} className="bg-[#F8F3E9] border border-[#E8DED0]/70 rounded-xl py-2.5"><div className="font-bold text-[14px] text-[#302421]">{v}</div><div className="text-[10px] text-[#81736D] font-semibold">{l}</div></div>
            ))}
          </div>
        </Card>
        <Card className="p-5 sm:p-6">
          <h3 className="font-display font-bold text-[17px] text-[#302421]">Top Lanes by Volume</h3>
          <p className="text-[12px] text-[#81736D] mt-0.5 mb-4">Origin → Destination · Last 30 days</p>
          <div className="space-y-3.5">
            {s?.lanes.slice(0, 5).map((l, i) => <HBar key={`${l.origin}-${l.destination}`} label={`${l.origin} → ${l.destination}`} value={l.value} max={s.lanes[0].value} color={["#641E2B", "#256B45", "#B8757D", "#A46214", "#49131F"][i]} />)}
            {s && !s.lanes.length && <p className="text-[12px] text-[#81736D]">No lanes yet.</p>}
          </div>
          <button onClick={() => go("reports")} className="mt-5 text-[12px] font-bold text-[#641E2B] hover:text-[#49131F] flex items-center gap-1 hover:gap-2 transition-all cursor-pointer">View full analytics <ChevronRight size={14} /></button>
        </Card>
        <Card className="p-5 sm:p-6">
          <div className="flex items-center justify-between mb-3"><h3 className="font-display font-bold text-[17px] text-[#302421]">Needs Attention</h3>{attention > 0 && <span className="text-[10px] font-bold bg-[#641E2B] text-[#FFFDF8] px-2.5 py-0.5 rounded-full">{attention}</span>}</div>
          {s && !attention && <p className="text-[12px] text-[#81736D]">Nothing is late, failed or stalled.</p>}
          <div className="space-y-2.5 max-h-[280px] overflow-y-auto">
            {s?.atRisk.map((r) => (
              <button key={r.id} onClick={() => setSelected(r.id)} className="w-full text-left flex gap-3 p-2.5 rounded-xl hover:bg-[#F8F3E9] cursor-pointer transition-colors">
                <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 bg-[#FBF0DD] text-[#A46214]"><AlertTriangle size={15} /></div>
                <div className="min-w-0"><div className="text-[12px] font-bold text-[#302421] truncate"><span className="mono">{r.trackingId}</span> · {r.city}</div><div className="text-[11px] text-[#81736D] truncate">{r.reason}</div></div>
              </button>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid lg:grid-cols-3 gap-5">
        <div className="space-y-5">
          <Card className="p-5 sm:p-6">
            <h3 className="font-display font-bold text-[17px] text-[#302421] mb-3.5">Quick Actions</h3>
            <div className="grid grid-cols-2 gap-2.5">
              {([["Book Shipment", PlusCircle, "book", "#641E2B"], ["Bulk Upload", Upload, "bulk", "#7B2838"], ["Live Tracking", MapPin, "tracking", "#256B45"], ["Dispatch", Truck, "dispatch", "#A46214"], ["Reports", FileText, "reports", "#49131F"], ["Autopilot", Sparkles, "autopilot", "#641E2B"], ["TrustProof", ShieldCheck, "trustproof", "#256B45"], ["Driver Portal", Smartphone, "portal", "#7B2838"], ["Readiness", Gauge, "readiness", "#A46214"], ["Exceptions", AlertTriangle, "exceptions", "#A4232E"]] as const).map(([label, Icon, view, color]) => (
                <button key={label} onClick={() => go(view)} className="flex flex-col items-start gap-2 p-3.5 rounded-xl bg-[#F8F3E9]/60 border border-[#E8DED0] hover:bg-[#FFFFFF] hover:border-[#B8757D]/60 hover:shadow-sm transition-all text-left cursor-pointer">
                  <span className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: `${color}14`, color }}><Icon size={16} /></span>
                  <span className="text-[12px] font-bold text-[#302421]">{label}</span>
                </button>
              ))}
            </div>
          </Card>
          <Card className="p-5 sm:p-6">
            <h3 className="font-display font-bold text-[17px] text-[#302421] mb-3.5 flex items-center gap-2"><Activity size={17} className="text-[#641E2B]" /> Recent Activity</h3>
            {s && !s.activity.length && <p className="text-[12px] text-[#81736D]">Activity appears here as parcels move.</p>}
            <div className="space-y-3">
              {s?.activity.map((a, i) => (
                <div key={i} className="flex gap-3">
                  <span className="w-2.5 h-2.5 rounded-full mt-1.5 shrink-0" style={{ background: statusColor(a.status ?? "") }} />
                  <div className="min-w-0"><div className="text-[12px] font-medium text-[#302421] leading-snug"><span className="mono font-bold">{a.trackingId}</span> {a.message}</div><div className="text-[10px] text-[#81736D] font-semibold mt-0.5">{timeAgo(a.at)}{a.actor ? ` · ${a.actor}` : ""}</div></div>
                </div>
              ))}
            </div>
          </Card>
        </div>
        <Card className="lg:col-span-2 overflow-hidden self-start">
          <div className="px-5 sm:px-6 py-4 flex items-center justify-between border-b border-[#E8DED0]">
            <div><h3 className="font-display font-bold text-[17px] text-[#302421]">Recent Shipments</h3><p className="text-[12px] text-[#81736D] mt-0.5">Latest bookings</p></div>
            <button onClick={() => go("shipments")} className="text-[12px] font-bold text-[#641E2B] hover:text-[#49131F] flex items-center gap-1 cursor-pointer">View all <ChevronRight size={14} /></button>
          </div>
          {recent.data && !recent.data.items.length ? <Empty icon={Package} title="No shipments yet" text="Your latest bookings will appear here." /> : (
            <div className="overflow-x-auto">
              <table className="w-full text-[13px] min-w-[560px]">
                <thead><tr className="text-left text-[11px] uppercase tracking-wider text-[#81736D] bg-[#F8F3E9]/70 border-b border-[#E8DED0]">{["Tracking", "Route", "Driver", "Expected", "Status"].map((h) => <th key={h} className="px-4 py-3 font-bold">{h}</th>)}</tr></thead>
                <tbody>
                  {recent.data?.items.map((r) => (
                    <tr key={r.id} className="border-b border-[#E8DED0]/60 hover:bg-[#F8F3E9]/70 cursor-pointer transition-colors" onClick={() => setSelected(r.id)}>
                      <td className="px-4 py-3.5"><span className="mono text-[12px] font-bold text-[#641E2B]">{r.trackingId}</span><div className="text-[11px] text-[#81736D]">{r.senderName}</div></td>
                      <td className="px-4 py-3.5"><div className="font-semibold text-[#302421] text-[12px]">{r.senderCity}</div><div className="text-[11px] text-[#81736D]">→ {r.receiverCity}</div></td>
                      <td className="px-4 py-3.5 text-[#302421] text-[12px] font-medium">{r.driverName ?? <span className="text-[#81736D]">Unassigned</span>}</td>
                      <td className="px-4 py-3.5 text-[#81736D] text-[12px] whitespace-nowrap">{formatDate(r.expectedDeliveryDate)}</td>
                      <td className="px-4 py-3.5"><Badge status={r.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
      {selected && <ShipmentDrawer id={selected} onClose={() => setSelected(null)} onChanged={() => { stats.reload(); recent.reload(); }} />}
    </div>
  );
}
