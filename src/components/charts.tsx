"use client";
import type { TrendPoint, StatusDistItem } from "@/lib/data";

export function WeeklyChart({ data = [] }: { data?: TrendPoint[] }) {
  if (data.length === 0) {
    return (
      <div className="h-[210px] flex flex-col items-center justify-center text-center px-4">
        <p className="text-[13px] font-medium text-[#81736D]">No shipment trend data yet.</p>
        <p className="text-[11px] text-[#A2958E] mt-1">Book or import shipments to see weekly performance.</p>
      </div>
    );
  }
  const max = Math.max(1, ...data.map((d) => Math.max(d.shipments, d.delivered)));
  const totalFailed = data.reduce((sum, d) => sum + d.failed, 0);
  return (
    <div>
      <div className="flex items-end gap-2 sm:gap-3 h-[210px] px-1">
        {data.map((d) => (
          <div key={d.day} className="flex-1 flex flex-col items-center gap-2 group cursor-pointer">
            <div className="text-[10px] font-bold text-[#81736D] opacity-0 group-hover:opacity-100 transition">{d.shipments.toLocaleString()}</div>
            <div className="w-full flex items-end justify-center gap-1.5 h-[160px]">
              <div className="w-[52%] max-w-[28px] rounded-t-lg bg-[#641E2B] hover:bg-[#49131F] transition-all relative shadow-sm" style={{ height: `${(d.shipments / max) * 100}%` }}>
                <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-[#FFFDF8]/85 hidden group-hover:block" />
              </div>
              <div className="w-[28%] max-w-[14px] rounded-t-md bg-[#B8757D] group-hover:bg-[#9E5B63] transition-all" style={{ height: `${(d.delivered / max) * 100}%` }} />
            </div>
            <div className="text-[11px] font-semibold text-[#81736D]">{d.day}</div>
          </div>
        ))}
      </div>
      <div className="flex gap-5 justify-center mt-3 text-[11px] font-medium text-[#81736D]">
        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded bg-[#641E2B]" /> Shipments</span>
        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded bg-[#B8757D]" /> Delivered</span>
        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded bg-[#A4232E]" /> Failed: {totalFailed} total</span>
      </div>
    </div>
  );
}

export function DonutChart({ data = [] }: { data?: StatusDistItem[] }) {
  const total = data.reduce((a, b) => a + b.value, 0);
  if (total === 0) {
    return (
      <div className="h-[150px] flex flex-col items-center justify-center text-center px-4">
        <p className="text-[13px] font-medium text-[#81736D]">No status data yet.</p>
        <p className="text-[11px] text-[#A2958E] mt-1">Status distribution will appear once shipments are added.</p>
      </div>
    );
  }
  let acc = 0;
  const R = 62, C = 2 * Math.PI * R;
  return (
    <div className="flex items-center gap-5">
      <div className="relative shrink-0">
        <svg width="150" height="150" viewBox="0 0 150 150">
          <circle cx="75" cy="75" r={R} fill="none" stroke="#EFE7D8" strokeWidth="18" />
          {data.map((s) => {
            const frac = s.value / total;
            const dash = frac * C;
            const offset = -acc * C + C * 0.25;
            acc += frac;
            return <circle key={s.label} cx="75" cy="75" r={R} fill="none" stroke={s.color} strokeWidth="18" strokeDasharray={`${dash} ${C - dash}`} strokeDashoffset={offset} strokeLinecap="butt" className="transition-all hover:opacity-80 cursor-pointer" />;
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <div className="font-display text-xl font-bold text-[#302421]">{total.toLocaleString()}</div>
          <div className="text-[10px] font-semibold text-[#81736D] uppercase tracking-wider">Total</div>
        </div>
      </div>
      <div className="flex-1 space-y-2.5">
        {data.map((s) => (
          <div key={s.label} className="flex items-center justify-between text-[13px]">
            <span className="flex items-center gap-2 font-medium text-[#302421]"><span className="w-2.5 h-2.5 rounded-full" style={{ background: s.color }} />{s.label}</span>
            <span className="font-bold text-[#302421]">{s.value.toLocaleString()} <span className="text-[#81736D] font-medium text-[11px]">({((s.value / total) * 100).toFixed(1)}%)</span></span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AreaChart({ data = [] }: { data?: number[] }) {
  if (data.length === 0) {
    return (
      <div className="h-[160px] flex items-center justify-center text-[13px] text-[#81736D]">
        No trend points recorded yet.
      </div>
    );
  }
  const max = Math.max(1, ...data);
  const w = 560, h = 160, pad = 10;
  const step = data.length > 1 ? (w - pad * 2) / (data.length - 1) : 0;
  const line = data.map((v, i) => `${pad + i * step},${h - 8 - (v / max) * (h - 24)}`).join(" ");
  const area = `${pad},${h - 8} ${line} ${w - pad},${h - 8}`;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-[160px]">
      <defs>
        <linearGradient id="ag" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#641E2B" stopOpacity="0.26" />
          <stop offset="100%" stopColor="#B8757D" stopOpacity="0.02" />
        </linearGradient>
      </defs>
      {[0.25, 0.5, 0.75, 1].map((f) => <line key={f} x1={pad} x2={w - pad} y1={h - 8 - (h - 24) * f} y2={h - 8 - (h - 24) * f} stroke="#E8DED0" strokeDasharray="3 4" />)}
      <polygon points={area} fill="url(#ag)" />
      <polyline points={line} fill="none" stroke="#641E2B" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      {data.map((v, i) => <circle key={i} cx={pad + i * step} cy={h - 8 - (v / max) * (h - 24)} r={i === data.length - 1 ? 5 : 3} fill={i === data.length - 1 ? "#49131F" : "#FFFDF8"} stroke="#641E2B" strokeWidth="2" />)}
    </svg>
  );
}

export function Sparkline({ data, color = "#641E2B" }: { data: number[]; color?: string }) {
  if (!data || data.length === 0) return <div className="h-8" />;
  const max = Math.max(...data), min = Math.min(...data);
  const denom = data.length > 1 ? data.length - 1 : 1;
  const pts = data.map((v, i) => `${(i / denom) * 100},${28 - ((v - min) / (max - min || 1)) * 24}`).join(" ");
  return <svg viewBox="0 0 100 30" className="w-full h-8"><polyline points={pts} fill="none" stroke={color} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" /></svg>;
}

export function HBar({ label, value, max, color }: { label: string; value: number; max: number; color: string }) {
  const safeMax = max > 0 ? max : 1;
  return (
    <div className="flex items-center gap-3 text-[13px]">
      <span className="w-28 shrink-0 font-medium text-[#302421] truncate">{label}</span>
      <div className="flex-1 h-2.5 bg-[#F3ECE0] rounded-full overflow-hidden">
        <div className="h-full rounded-full transition-all" style={{ width: `${(value / safeMax) * 100}%`, background: color }} />
      </div>
      <span className="w-12 text-right font-bold text-[#302421]">{value.toLocaleString()}</span>
    </div>
  );
}
