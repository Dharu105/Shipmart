"use client";
import { useMemo, useState } from "react";
import { Download, TrendingUp, Users, Building2, Package, CheckCircle2, XCircle, Gauge, ArrowUpDown, FlaskConical, Percent, Target, Clock } from "lucide-react";
import { Card, PageHead, btnPrimary, inputCls } from "./ui";
import { trendSeries, driverPerformance, hubPerformance, reportKpis } from "@/lib/intel";

const RANGES = ["Last 7 days","Last 30 days","Last quarter","Year to date"];
const RANGE_FACTOR:Record<string,number> = { "Last 7 days":0.19, "Last 30 days":1, "Last quarter":2.8, "Year to date":9.4 };
const METRICS = [
  { k:"shipments", label:"Shipments", color:"#641E2B" },
  { k:"delivered", label:"Delivered", color:"#256B45" },
  { k:"failed", label:"Failed", color:"#A4232E" },
  { k:"firstAttempt", label:"First-attempt %", color:"#B8757D" },
] as const;
type Metric = typeof METRICS[number]["k"];

function fmt(n:number){ return n>=1000? n.toLocaleString("en-US",{maximumFractionDigits:0}) : String(n); }

export function ReportsView({toast}:{toast:(m:string)=>void}){
  const [range,setRange]=useState(RANGES[1]);
  const [metric,setMetric]=useState<Metric>("shipments");
  const [hubFilter,setHubFilter]=useState("All hubs");
  const [sortKey,setSortKey]=useState<"score"|"deliveries"|"onTime"|"firstAttempt">("score");

  const factor=RANGE_FACTOR[range];
  const data = useMemo(()=>trendSeries.map(d=>({ ...d, shipments:Math.round(d.shipments*factor), delivered:Math.round(d.delivered*factor), failed:Math.max(1,Math.round(d.failed*factor)) })),[factor]);
  const totals = data.reduce((a,d)=>({shipments:a.shipments+d.shipments,delivered:a.delivered+d.delivered,failed:a.failed+d.failed}),{shipments:0,delivered:0,failed:0});
  const successRate = Math.round((totals.delivered/totals.shipments)*1000)/10;
  const failedRate = Math.round((totals.failed/totals.shipments)*1000)/10;
  const firstAttempt = Math.round((data.reduce((a,d)=>a+d.firstAttempt,0)/data.length)*10)/10;

  const activeMetric = METRICS.find(m=>m.k===metric)!;
  const valFor=(d:typeof data[number])=> metric==="firstAttempt"? d.firstAttempt : d[metric];
  const maxVal = Math.max(...data.map(valFor));

  const drivers = useMemo(()=>{
    const list = hubFilter==="All hubs"? driverPerformance : driverPerformance.filter(d=>d.hub===hubFilter);
    return [...list].sort((a,b)=>b[sortKey]-a[sortKey]);
  },[hubFilter,sortKey]);
  const hubsList = hubFilter==="All hubs"? hubPerformance : hubPerformance.filter(h=>h.hub===hubFilter);

  const exportCsv=()=>{
    const rows=[
      ["ShipSmart 360 — Reports & Analytics (sample data)",range],
      [],
      ["Metric","Value"],
      ["Total shipments",fmt(totals.shipments)],
      ["Delivered",fmt(totals.delivered)],
      ["Failed",fmt(totals.failed)],
      ["Delivery success rate",successRate+"%"],
      ["First-attempt delivery rate",firstAttempt+"%"],
      ["Failed delivery percentage",failedRate+"%"],
      [],
      ["Driver","Hub","Deliveries","On-time %","First attempt %","Failed","Rating","Score"],
      ...driverPerformance.map(d=>[d.name,d.hub,d.deliveries,d.onTime,d.firstAttempt,d.failed,d.rating,d.score]),
      [],
      ["Hub","Inbound","Outbound","Dwell (min)","Scan accuracy %","On-time %","Score"],
      ...hubPerformance.map(h=>[h.hub,h.inbound,h.outbound,h.dwell,h.accuracy,h.onTime,h.score]),
    ].map(r=>r.join(",")).join("\n");
    const blob=new Blob([rows],{type:"text/csv"}); const url=URL.createObjectURL(blob);
    const a=document.createElement("a"); a.href=url; a.download="shipsmart-reports.csv"; a.click(); URL.revokeObjectURL(url);
    toast("Analytics report exported for "+range);
  };

  return (
    <div className="anim-in">
      <PageHead title="Reports & Analytics" sub="Network performance, delivery quality and asset productivity" actions={<>
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold bg-[#FBF0DD] text-[#9E5E16] border border-[#9E5E16]/20 px-3 py-2 rounded-xl"><FlaskConical size={13}/> SAMPLE DATA</span>
        <select value={range} onChange={e=>setRange(e.target.value)} className={inputCls+" !w-auto"}>{RANGES.map(r=><option key={r}>{r}</option>)}</select>
        <button className={btnPrimary} onClick={exportCsv}><Download size={15}/> Export</button>
      </>}/>

      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5 mb-5">
        {[
          {l:"Total Shipments",v:fmt(totals.shipments),d:"+12.4%",up:true,i:Package,c:"#641E2B"},
          {l:"Delivery Success Rate",v:successRate+"%",d:"+1.6 pt",up:true,i:CheckCircle2,c:"#256B45"},
          {l:"First-Attempt Rate",v:firstAttempt+"%",d:"+2.2 pt",up:true,i:Target,c:"#7B2838"},
          {l:"Failed Delivery %",v:failedRate+"%",d:"-0.4 pt",up:false,i:XCircle,c:"#A4232E"},
          {l:"Avg Delivery Time",v:reportKpis.avgDeliveryDays+" days",d:"-0.3 d",up:true,i:Clock,c:"#49131F"},
          {l:"Revenue",v:"$"+(reportKpis.revenue/1000000).toFixed(2)+"M",d:"+14.2%",up:true,i:TrendingUp,c:"#A46214"},
        ].map(k=>{const I=k.i; return (
          <Card key={k.l} className="p-4"><div className="flex items-start justify-between"><div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{background:k.c+"18",color:k.c}}><I size={15}/></div><span className={`text-[10px] font-bold ${k.up?"text-[#256B45]":"text-[#A4232E]"}`}>{k.d}</span></div><div className="font-display text-[21px] font-bold text-[#302421] mt-2 leading-none">{k.v}</div><div className="text-[10px] font-semibold text-[#81736D] mt-1">{k.l}</div></Card>
        );})}
      </div>

      <div className="grid lg:grid-cols-3 gap-5 mb-5">
        <Card className="lg:col-span-2 p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
            <div><h3 className="font-display font-bold text-[17px] text-[#302421]">Shipment Trends</h3><p className="text-[12px] text-[#81736D] mt-0.5">{range} · click a metric to switch the chart</p></div>
            <div className="flex gap-1.5 flex-wrap">{METRICS.map(m=><button key={m.k} onClick={()=>setMetric(m.k)} className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${metric===m.k?"text-[#FFFDF8] shadow-sm":"bg-[#F3ECE0] text-[#81736D] hover:bg-[#EAE0CE] hover:text-[#302421]"}`} style={metric===m.k?{background:m.color}:undefined}>{m.label}</button>)}</div>
          </div>
          <div className="flex items-end gap-2 h-[190px]">
            {data.map(d=>{
              const v=valFor(d); const h=metric==="firstAttempt"? ((v-80)/20)*100 : (v/maxVal)*100;
              return <div key={d.label} className="flex-1 flex flex-col items-center gap-1.5 group">
                <span className="text-[9px] font-bold text-[#81736D] opacity-0 group-hover:opacity-100 transition">{metric==="firstAttempt"?v+"%":fmt(v)}</span>
                <div className="w-full flex items-end justify-center h-[140px]"><div className="w-full max-w-[34px] rounded-t-lg transition-all" style={{height:`${Math.max(6,h)}%`,background:activeMetric.color,opacity:0.9}}/></div>
                <span className="text-[9px] font-bold text-[#81736D] whitespace-nowrap">{d.label}</span>
              </div>;
            })}
          </div>
          <div className="grid grid-cols-3 gap-2 mt-4">
            {[{l:"Shipments",v:fmt(totals.shipments),c:"#641E2B"},{l:"Delivered",v:fmt(totals.delivered),c:"#256B45"},{l:"Failed",v:fmt(totals.failed),c:"#A4232E"}].map(x=>(
              <div key={x.l} className="bg-[#F8F3E9] border border-[#E8DED0]/70 rounded-xl py-2 text-center"><div className="font-bold text-[13px]" style={{color:x.c}}>{x.v}</div><div className="text-[9px] font-bold uppercase text-[#81736D]">{x.l}</div></div>
            ))}
          </div>
        </Card>
        <Card className="p-5 sm:p-6">
          <h3 className="font-display font-bold text-[17px] text-[#302421]">Delivery Quality</h3>
          <p className="text-[12px] text-[#81736D] mt-0.5 mb-4">Share of total volume</p>
          <div className="space-y-3.5">
            {[{l:"Delivered successfully",v:successRate,c:"#256B45"},{l:"First-attempt success",v:firstAttempt,c:"#641E2B"},{l:"Delayed / rescheduled",v:Math.round((100-successRate)*60)/100,c:"#A46214"},{l:"Failed / returned",v:failedRate,c:"#A4232E"}].map(x=>(
              <div key={x.l}><div className="flex justify-between text-[11px] font-bold mb-1"><span className="text-[#302421]">{x.l}</span><span style={{color:x.c}}>{x.v}%</span></div><div className="h-2 bg-[#F3ECE0] rounded-full overflow-hidden"><div className="h-full rounded-full" style={{width:`${x.v}%`,background:x.c}}/></div></div>
            ))}
          </div>
          <div className="mt-4 border-t border-[#E8DED0] pt-3 space-y-1.5 text-[11px]">
            <div className="flex justify-between"><span className="text-[#81736D]">On-time delivery</span><span className="font-bold text-[#256B45]">96.4%</span></div>
            <div className="flex justify-between"><span className="text-[#81736D]">Customer satisfaction</span><span className="font-bold text-[#302421]">4.8 / 5.0</span></div>
            <div className="flex justify-between"><span className="text-[#81736D]">Damage rate</span><span className="font-bold text-[#302421]">0.31%</span></div>
          </div>
        </Card>
      </div>

      <Card className="overflow-hidden mb-5">
        <div className="px-5 py-4 border-b border-[#E8DED0] flex flex-wrap items-center justify-between gap-2">
          <div><h3 className="font-display font-bold text-[17px] text-[#302421] flex items-center gap-1.5"><Users size={15} className="text-[#641E2B]"/> Driver Performance</h3><p className="text-[12px] text-[#81736D]">Ranked on first-attempt success, punctuality and volume</p></div>
          <div className="flex gap-2 items-center">
            <select value={hubFilter} onChange={e=>setHubFilter(e.target.value)} className={inputCls+" !w-auto !py-1.5 !text-[11px]"}><option>All hubs</option>{hubPerformance.map(h=><option key={h.hub}>{h.hub}</option>)}</select>
            <div className="relative"><select value={sortKey} onChange={e=>setSortKey(e.target.value as any)} className={inputCls+" !w-auto !py-1.5 !text-[11px] !pr-7 appearance-none"}><option value="score">Sort: Score</option><option value="deliveries">Sort: Deliveries</option><option value="onTime">Sort: On-time</option><option value="firstAttempt">Sort: First attempt</option></select><ArrowUpDown size={12} className="absolute right-2 top-1/2 -translate-y-1/2 text-[#81736D] pointer-events-none"/></div>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-[12px] min-w-[720px]">
            <thead><tr className="text-left text-[10px] uppercase tracking-wider text-[#81736D] bg-[#F8F3E9]/85 border-b border-[#E8DED0]"><th className="px-5 py-2.5 font-bold">Driver</th><th className="px-3 py-2.5 font-bold">Hub</th><th className="px-3 py-2.5 font-bold">Deliveries</th><th className="px-3 py-2.5 font-bold">On-time</th><th className="px-3 py-2.5 font-bold">First attempt</th><th className="px-3 py-2.5 font-bold">Failed</th><th className="px-3 py-2.5 font-bold">Rating</th><th className="px-3 py-2.5 font-bold">Score</th></tr></thead>
            <tbody>{drivers.map(d=>(
              <tr key={d.name} className="border-t border-[#E8DED0]/60 hover:bg-[#F8F3E9]/60">
                <td className="px-5 py-3 font-bold text-[#302421]">{d.name}</td>
                <td className="px-3 py-3 text-[#81736D]">{d.hub}</td>
                <td className="px-3 py-3 font-semibold text-[#302421]">{d.deliveries.toLocaleString()}</td>
                <td className="px-3 py-3"><span className="font-bold text-[#256B45]">{d.onTime}%</span></td>
                <td className="px-3 py-3"><span className="font-bold text-[#641E2B]">{d.firstAttempt}%</span></td>
                <td className="px-3 py-3"><span className={`font-bold ${d.failed>30?"text-[#A4232E]":"text-[#302421]"}`}>{d.failed}</span></td>
                <td className="px-3 py-3 text-[#302421]">{d.rating} ★</td>
                <td className="px-3 py-3"><div className="flex items-center gap-2"><div className="w-14 h-1.5 bg-[#F3ECE0] rounded-full overflow-hidden"><div className="h-full rounded-full" style={{width:`${d.score}%`,background:d.score>=90?"#256B45":d.score>=80?"#A46214":"#A4232E"}}/></div><span className="font-bold text-[#302421]">{d.score}</span></div></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </Card>

      <Card className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4"><h3 className="font-display font-bold text-[17px] text-[#302421] flex items-center gap-1.5"><Building2 size={15} className="text-[#641E2B]"/> Hub Performance</h3><span className="text-[11px] font-bold text-[#81736D]">{hubFilter}</span></div>
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {hubsList.map(h=>(
            <div key={h.hub} className="border border-[#E8DED0] bg-[#FFFFFF] rounded-2xl p-4">
              <div className="flex items-start justify-between"><div><div className="font-display font-bold text-[14px] text-[#302421]">{h.hub}</div><div className="text-[10px] text-[#81736D]">{h.scans.toLocaleString()} scans · {h.dwell} min dwell</div></div><span className="text-[11px] font-bold px-2 py-1 rounded-lg" style={{background:h.score>=95?"#E7F3EC":h.score>=90?"#FBF0DD":"#FBE8EA",color:h.score>=95?"#256B45":h.score>=90?"#9E5E16":"#A4232E"}}>{h.score}</span></div>
              <div className="mt-3 space-y-1.5 text-[10px]">
                <div><div className="flex justify-between font-bold text-[#81736D]"><span>Scan accuracy</span><span>{h.accuracy}%</span></div><div className="h-1.5 bg-[#F3ECE0] rounded-full mt-1 overflow-hidden"><div className="h-full bg-[#641E2B] rounded-full" style={{width:`${h.accuracy}%`}}/></div></div>
                <div><div className="flex justify-between font-bold text-[#81736D]"><span>On-time dispatch</span><span>{h.onTime}%</span></div><div className="h-1.5 bg-[#F3ECE0] rounded-full mt-1 overflow-hidden"><div className="h-full bg-[#256B45] rounded-full" style={{width:`${h.onTime}%`}}/></div></div>
              </div>
              <div className="grid grid-cols-3 gap-1.5 mt-3 text-center">
                <div className="bg-[#F8F3E9] rounded-lg py-1.5"><div className="font-bold text-[11px] text-[#302421]">{h.inbound.toLocaleString()}</div><div className="text-[8px] font-bold uppercase text-[#81736D]">In</div></div>
                <div className="bg-[#F8F3E9] rounded-lg py-1.5"><div className="font-bold text-[11px] text-[#302421]">{h.outbound.toLocaleString()}</div><div className="text-[8px] font-bold uppercase text-[#81736D]">Out</div></div>
                <div className="bg-[#F8F3E9] rounded-lg py-1.5"><div className="font-bold text-[11px] text-[#A4232E]">{h.damaged}</div><div className="text-[8px] font-bold uppercase text-[#81736D]">Damaged</div></div>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#81736D] bg-[#F8F3E9] border border-[#E8DED0]/80 rounded-xl p-3">
          <span className="flex items-center gap-1.5"><Gauge size={13}/> Network first-attempt rate <b className="text-[#302421]">{firstAttempt}%</b> · success <b className="text-[#256B45]">{successRate}%</b> · failed <b className="text-[#A4232E]">{failedRate}%</b></span>
          <span className="flex items-center gap-1.5 font-semibold text-[#9E5E16]"><Percent size={12}/> Figures are simulated sample data for demonstration</span>
        </div>
      </Card>
    </div>
  );
}
