"use client";
import { useMemo, useState } from "react";
import { Truck, Users, MapPin, Package, Route, Sparkles, CheckCircle2, ChevronRight, X, AlertTriangle, Brain, ShieldCheck, Gauge, Bell, Navigation, FlaskConical, TrendingUp, Activity } from "lucide-react";
import { Card, Badge, PageHead, btnPrimary, btnGhost, inputCls } from "./ui";
import type { Shipment } from "@/lib/data";
import { recommendDrivers, fleet, assignedDeliveries, ZONES, readinessFor, type DriverRec, type ReadinessResult } from "@/lib/intel";

function ScoreRing({score,size=64,color,label}:{score:number;size?:number;color?:string;label?:string}){
  const r=(size-10)/2, C=2*Math.PI*r;
  const c = color ?? (score>=80?"#256B45":score>=60?"#A46214":"#A4232E");
  return (
    <div className="relative shrink-0" style={{width:size,height:size}}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="#EFE7D8" strokeWidth="6"/>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={c} strokeWidth="6" strokeLinecap="round" strokeDasharray={`${(score/100)*C} ${C}`} className="transition-all duration-700"/>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center"><span className="font-display font-bold text-[#302421]" style={{fontSize:size*0.28}}>{score}</span>{label&&<span className="text-[8px] font-bold uppercase text-[#81736D]">{label}</span>}</div>
    </div>
  );
}

/* ============================ SMART DISPATCH AUTOPILOT ============================ */
export function SmartDispatchAutopilot({shipments,toast,onAssign}:{shipments:Shipment[];toast:(m:string)=>void;onAssign:(tracking:string,driver:string)=>void}){
  const unassigned = shipments.filter(s=>s.status==="Pending"||s.status==="Processing"||s.driver.includes("Unassigned"));
  const [selectedId,setSelectedId]=useState<string>(unassigned[0]?.id ?? shipments[0]?.id ?? "");
  const [assignments,setAssignments]=useState<Record<string,{driver:string;score:number}>>({});
  const [chosen,setChosen]=useState<Record<string,string>>({});
  const selected = shipments.find(s=>s.id===selectedId) ?? unassigned[0] ?? shipments[0];
  const recs: DriverRec[] = useMemo(()=> selected ? recommendDrivers(selected,3) : [],[selected]);
  if(!selected){
    return (
      <div className="space-y-6 anim-in">
        <PageHead title="Smart Dispatch Autopilot" subtitle="AI-assisted driver matching and route assignment"/>
        <Card className="p-10 text-center">
          <div className="w-12 h-12 rounded-2xl bg-[#F4E7E9] text-[#641E2B] flex items-center justify-center mx-auto mb-3"><Sparkles size={22}/></div>
          <h3 className="font-display text-[16px] font-bold text-[#302421]">No shipments awaiting dispatch</h3>
          <p className="text-[13px] text-[#81736D] mt-1 max-w-md mx-auto">Book or import a shipment to get smart driver recommendations.</p>
        </Card>
      </div>
    );
  }
  const available = fleet.filter(d=>d.status==="Available");
  const pendingCount = unassigned.filter(s=>!assignments[s.tracking]).length;
  const avgScore = Math.round(recs.reduce((a,r)=>a+r.total,0)/Math.max(1,recs.length));

  const confirm=(rec:DriverRec)=>{
    setAssignments({...assignments,[selected.tracking]:{driver:rec.driver.name,score:rec.total}});
    onAssign(selected.tracking, rec.driver.name);
    toast(`${selected.tracking} auto-assigned to ${rec.driver.name} · match score ${rec.total}/100`);
    const next = unassigned.find(s=>s.tracking!==selected.tracking && !assignments[s.tracking]);
    if(next) setSelectedId(next.id);
  };

  return (
    <div className="anim-in">
      <PageHead title="Smart Dispatch Autopilot" sub="Intelligent driver matching across distance, workload, capacity, deadlines & zones" actions={<>
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold bg-[#F4E7E9] text-[#641E2B] border border-[#B8757D]/35 px-3 py-2 rounded-xl"><Sparkles size={13}/> RULE-BASED RECOMMENDATIONS</span>
        <button className={btnGhost} onClick={()=>toast("Autopilot re-scored all 8 drivers across 5 zones")}><Activity size={15}/> Re-run Optimizer</button>
      </>}/>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 mb-5">
        {[
          {l:"Unassigned Shipments",v:pendingCount,c:"#A46214",i:Package},
          {l:"Available Drivers",v:available.length,c:"#256B45",i:Users},
          {l:"Assigned Deliveries",v:assignedDeliveries.length+Object.keys(assignments).length,c:"#641E2B",i:Truck},
          {l:"Avg. Match Score",v:avgScore+"%",c:"#7B2838",i:Gauge},
        ].map(k=>{ const I=k.i; return (
          <Card key={k.l} className="p-4 flex items-center justify-between"><div><div className="text-[11px] font-bold text-[#81736D] uppercase tracking-wider">{k.l}</div><div className="font-display text-[24px] font-bold mt-1" style={{color:k.c}}>{k.v}</div></div><div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{background:k.c+"18",color:k.c}}><I size={17}/></div></Card>
        );})}
      </div>

      <div className="grid lg:grid-cols-3 gap-5 items-start mb-5">
        {/* Queue */}
        <Card className="overflow-hidden">
          <div className="px-4 py-3.5 border-b border-[#E8DED0] flex items-center justify-between bg-[#F8F3E9]/60"><h3 className="font-display font-bold text-[15px] text-[#302421]">Awaiting Assignment</h3><span className="text-[10px] font-bold bg-[#FBF0DD] text-[#9E5E16] px-2 py-1 rounded-full">{pendingCount} OPEN</span></div>
          <div className="max-h-[520px] overflow-y-auto divide-y divide-[#E8DED0]/60">
            {unassigned.map(s=>{
              const done = assignments[s.tracking];
              return (
                <button key={s.id} onClick={()=>setSelectedId(s.id)} className={`w-full text-left p-3.5 transition-colors hover:bg-[#F8F3E9] border-l-4 cursor-pointer ${selected.id===s.id?"bg-[#F6ECEE]/70 border-[#641E2B]":"border-transparent"}`}>
                  <div className="flex items-center justify-between gap-2"><span className="mono text-[11px] font-bold text-[#641E2B]">{s.tracking}</span>{done?<span className="text-[9px] font-bold bg-[#E7F3EC] text-[#256B45] px-2 py-0.5 rounded-full inline-flex items-center gap-1"><CheckCircle2 size={9}/> ASSIGNED</span>:<Badge status={s.status}/>}</div>
                  <div className="text-[12px] font-bold text-[#302421] mt-1 truncate">{s.shipper} → {s.receiver}</div>
                  <div className="text-[11px] text-[#81736D] truncate">{s.origin} → {s.destination}</div>
                  <div className="flex gap-1.5 mt-2 flex-wrap"><span className="text-[9px] font-bold bg-[#F3ECE0] text-[#81736D] px-2 py-0.5 rounded-full">{s.service.toUpperCase()}</span><span className="text-[9px] font-bold bg-[#F3ECE0] text-[#81736D] px-2 py-0.5 rounded-full">{s.weight}</span>{done&&<span className="text-[9px] font-bold bg-[#E7F3EC] text-[#256B45] px-2 py-0.5 rounded-full">{done.driver}</span>}</div>
                </button>
              );
            })}
            {unassigned.length===0 && <div className="p-8 text-center text-[13px] text-[#81736D] font-medium">All shipments assigned 🎉</div>}
          </div>
        </Card>

        {/* Recommendations */}
        <Card className="lg:col-span-2 p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#E8DED0]">
            <div>
              <div className="flex items-center gap-2"><Sparkles size={15} className="text-[#641E2B]"/><h3 className="font-display font-bold text-[17px] text-[#302421]">Autopilot Recommendations</h3><span className="text-[9px] font-bold bg-[#F4E7E9] text-[#641E2B] px-2 py-0.5 rounded-full">TOP 3</span></div>
              <div className="mono text-[12px] font-bold text-[#641E2B] mt-1.5">{selected.tracking}</div>
              <div className="text-[12px] text-[#81736D]">{selected.origin} → {selected.destination} · {selected.service} · {selected.weight} · ETA {selected.eta}</div>
            </div>
            <div className="text-right"><div className="text-[10px] font-bold uppercase text-[#81736D]">Target zone</div><div className="text-[13px] font-bold text-[#302421]">{recs[0]?.factors[5].note ?? "—"}</div></div>
          </div>
          <div className="space-y-3 mt-4">
            {recs.map((r,idx)=>{
              const isChosen = chosen[selected.id]===r.driver.name || assignments[selected.tracking]?.driver===r.driver.name;
              const assignedNow = assignments[selected.tracking];
              return (
                <div key={r.driver.id} className={`rounded-2xl border-2 p-4 transition-all ${isChosen?"border-[#641E2B] bg-[#F6ECEE]/55":r.eligible?"border-[#E8DED0] bg-[#FFFFFF] hover:border-[#B8757D]/60":"border-[#E8DED0] opacity-80"}`}>
                  <div className="flex items-start gap-3">
                    <ScoreRing score={r.total} size={58}/>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-[14px] text-[#302421]">{r.driver.name}</span>
                        {idx===0 && <span className="text-[9px] font-bold bg-[#E7F3EC] text-[#256B45] px-2 py-0.5 rounded-full">BEST MATCH</span>}
                        <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${r.driver.status==="Available"?"bg-[#E7F3EC] text-[#256B45]":r.driver.status==="Loading"?"bg-[#FBF0DD] text-[#9E5E16]":"bg-[#F4E7E9] text-[#641E2B]"}`}>{r.driver.status.toUpperCase()}</span>
                        {!r.eligible && <span className="text-[9px] font-bold bg-[#FBE8EA] text-[#A4232E] px-2 py-0.5 rounded-full">CAPACITY RISK</span>}
                      </div>
                      <div className="text-[11px] text-[#81736D] mt-0.5">{r.driver.vehicle} · {r.driver.plate} · {r.driver.hub} · ★ {r.driver.rating}</div>
                      <p className="text-[11px] text-[#302421]/85 mt-1.5 leading-relaxed">{r.reason}</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 mt-3">
                    {r.factors.map(f=>(
                      <div key={f.label} className="bg-[#F8F3E9] rounded-lg px-2 py-1.5 border border-[#E8DED0]/80">
                        <div className="flex justify-between text-[9px] font-bold text-[#81736D]"><span className="truncate">{f.label}</span><span style={{color:f.score>=80?"#256B45":f.score>=55?"#A46214":"#A4232E"}}>{f.score}</span></div>
                        <div className="h-1 bg-[#E8DED0] rounded-full mt-1 overflow-hidden"><div className="h-full rounded-full" style={{width:`${f.score}%`,background:f.score>=80?"#256B45":f.score>=55?"#A46214":"#A4232E"}}/></div>
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center justify-between gap-2 mt-3">
                    <span className="text-[10px] font-semibold text-[#81736D]">{r.eligible?"Capacity & shift constraints satisfied":"Insufficient capacity for parcel weight"}</span>
                    <div className="flex gap-2">
                      <button className={btnGhost+" !py-1.5 !px-3 !text-[11px]"} onClick={()=>setChosen({...chosen,[selected.id]:r.driver.name})}>{isChosen?"Selected":"Select driver"}</button>
                      <button disabled={!r.eligible||!!assignedNow} onClick={()=>confirm(r)} className="px-3 py-1.5 rounded-lg bg-[#49131F] hover:bg-[#641E2B] disabled:opacity-40 text-[#F8F3E9] text-[11px] font-semibold transition inline-flex items-center gap-1 cursor-pointer">{assignedNow?.driver===r.driver.name?<><CheckCircle2 size={12}/> Assigned</>:<>Confirm assignment <ChevronRight size={12}/></>}</button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-4 bg-[#49131F] text-[#F8F3E9] border border-[#B8757D]/30 rounded-xl p-3.5 flex items-start gap-2.5">
            <Brain size={16} className="text-[#E6C5C9] shrink-0 mt-0.5"/>
            <p className="text-[11px] leading-relaxed text-[#F8F3E9]/85"><b className="text-[#FFFDF8]">How scoring works:</b> each driver is scored on six weighted factors — distance 20, availability 20, workload 15, capacity 15, deadline fit 15, zone compatibility 15. A transparent rule-based model; scores and driver telemetry are <b className="text-[#FFFDF8]">simulated for this prototype</b>.</p>
          </div>
        </Card>
      </div>

      {/* Assigned + availability + zones */}
      <div className="grid lg:grid-cols-3 gap-5 items-start">
        <Card className="lg:col-span-2 overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E8DED0] flex items-center justify-between"><h3 className="font-display font-bold text-[16px] text-[#302421]">Assigned Deliveries</h3><span className="text-[11px] font-bold text-[#81736D]">Live dispatch board</span></div>
          <div className="overflow-x-auto">
            <table className="w-full text-[12px] min-w-[560px]">
              <thead><tr className="text-left text-[10px] uppercase tracking-wider text-[#81736D] bg-[#F8F3E9]/85 border-b border-[#E8DED0]"><th className="px-5 py-2.5 font-bold">Driver</th><th className="px-3 py-2.5 font-bold">Vehicle</th><th className="px-3 py-2.5 font-bold">Zone</th><th className="px-3 py-2.5 font-bold">Progress</th><th className="px-3 py-2.5 font-bold">ETA</th><th className="px-3 py-2.5"/></tr></thead>
              <tbody>
                {assignedDeliveries.map(a=>(
                  <tr key={a.tracking} className="border-t border-[#E8DED0]/60 hover:bg-[#F8F3E9]/70">
                    <td className="px-5 py-3"><div className="font-bold text-[#302421]">{a.driver}</div><div className="mono text-[10px] text-[#641E2B]">{a.tracking}</div></td>
                    <td className="px-3 py-3 mono text-[#81736D]">{a.vehicle}</td>
                    <td className="px-3 py-3"><span className="text-[10px] font-bold bg-[#F3ECE0] text-[#302421] px-2 py-0.5 rounded-full">{a.zone}</span></td>
                    <td className="px-3 py-3"><div className="flex items-center gap-2"><div className="w-20 h-1.5 bg-[#F3ECE0] rounded-full overflow-hidden"><div className="h-full bg-[#641E2B] rounded-full" style={{width:`${a.progress}%`}}/></div><span className="text-[10px] font-bold text-[#81736D]">{a.completed}/{a.stops}</span></div></td>
                    <td className="px-3 py-3 font-semibold text-[#302421]">{a.eta}</td>
                    <td className="px-3 py-3"><button onClick={()=>toast("Live route opened for "+a.driver)} className="text-[10px] font-bold text-[#641E2B] hover:underline cursor-pointer">Track</button></td>
                  </tr>
                ))}
                {Object.entries(assignments).map(([tracking,a])=>(
                  <tr key={tracking} className="border-t border-[#E8DED0]/60 bg-[#E7F3EC]/50">
                    <td className="px-5 py-3"><div className="font-bold text-[#302421]">{a.driver}</div><div className="mono text-[10px] text-[#641E2B]">{tracking}</div></td>
                    <td className="px-3 py-3 text-[#81736D]">—</td>
                    <td className="px-3 py-3"><span className="text-[10px] font-bold bg-[#E7F3EC] text-[#256B45] px-2 py-0.5 rounded-full">NEW</span></td>
                    <td className="px-3 py-3"><span className="text-[10px] font-bold text-[#256B45]">Assigned · score {a.score}</span></td>
                    <td className="px-3 py-3 text-[#81736D]">Immediate</td>
                    <td className="px-3 py-3"><button onClick={()=>toast("Dispatch notification sent to "+a.driver)} className="text-[10px] font-bold text-[#641E2B] hover:underline cursor-pointer">Notify</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
        <div className="space-y-4 w-full">
          <Card className="p-5">
            <h3 className="font-display font-bold text-[15px] text-[#302421] mb-3 flex items-center gap-2"><Users size={15} className="text-[#641E2B]"/> Driver Availability & Capacity</h3>
            <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
              {fleet.map(d=>{
                const used=Math.round((d.usedKg/d.capacityKg)*100);
                return (
                  <div key={d.id}>
                    <div className="flex items-center justify-between text-[11px]"><span className="font-bold text-[#302421] flex items-center gap-1.5"><span className="w-5 h-5 rounded-full text-[#FFFDF8] flex items-center justify-center text-[8px] font-bold" style={{background:d.color}}>{d.avatar}</span>{d.name}</span><span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full ${d.status==="Available"?"bg-[#E7F3EC] text-[#256B45]":d.status==="On Route"?"bg-[#F4E7E9] text-[#641E2B]":"bg-[#FBF0DD] text-[#9E5E16]"}`}>{d.status.toUpperCase()}</span></div>
                    <div className="flex items-center gap-2 mt-1"><div className="flex-1 h-1.5 bg-[#F3ECE0] rounded-full overflow-hidden"><div className="h-full rounded-full" style={{width:`${used}%`,background:used>90?"#A4232E":used>70?"#A46214":"#256B45"}}/></div><span className="text-[9px] font-bold text-[#81736D] w-24 text-right">{d.usedKg}/{d.capacityKg} kg</span></div>
                  </div>
                );
              })}
            </div>
          </Card>
          <Card className="p-5">
            <h3 className="font-display font-bold text-[15px] text-[#302421] mb-3 flex items-center gap-2"><MapPin size={15} className="text-[#641E2B]"/> Delivery Zones</h3>
            <div className="grid grid-cols-2 gap-2">
              {ZONES.map((z,i)=>{
                const count=fleet.filter(d=>d.zone===z).length;
                const load=[72,88,64,91,58][i];
                return <div key={z} className="border border-[#E8DED0] bg-[#F8F3E9]/50 rounded-xl p-2.5"><div className="text-[11px] font-bold text-[#302421] truncate">{z}</div><div className="text-[10px] text-[#81736D]">{count} driver{count!==1?"s":""} · {load}% load</div><div className="h-1 bg-[#E8DED0] rounded-full mt-1.5 overflow-hidden"><div className="h-full rounded-full" style={{width:`${load}%`,background:load>85?"#A4232E":load>70?"#A46214":"#256B45"}}/></div></div>;
              })}
            </div>
            <div className="mt-3 flex items-center gap-1.5 text-[10px] font-semibold text-[#9E5E16] bg-[#FBF0DD] border border-[#9E5E16]/20 rounded-lg px-2.5 py-2"><Route size={12}/> Route recommendation: shift 2 loads from West Corridor → South Belt</div>
          </Card>
        </div>
      </div>
    </div>
  );
}

/* ============================ DELIVERY INTELLIGENCE ENGINE ============================ */
export function ReadinessEngine({shipments,toast,onTrack}:{shipments:Shipment[];toast:(m:string)=>void;onTrack:(t:string)=>void}){
  const [risk,setRisk]=useState("All");
  const [query,setQuery]=useState("");
  const [selected,setSelected]=useState<Shipment|null>(null);
  const scored = useMemo(()=>shipments.map(s=>({s,r:readinessFor(s)})), [shipments]);
  const filtered = scored.filter(x=>(risk==="All"||x.r.level===risk)&&(!query||x.s.tracking.toLowerCase().includes(query.toLowerCase())||x.s.receiver.toLowerCase().includes(query.toLowerCase())||x.s.destination.toLowerCase().includes(query.toLowerCase())));
  const counts={low:scored.filter(x=>x.r.level==="Low Risk").length,med:scored.filter(x=>x.r.level==="Medium Risk").length,high:scored.filter(x=>x.r.level==="High Risk").length};
  const avg=Math.round(scored.reduce((a,x)=>a+x.r.score,0)/Math.max(1,scored.length));
  const selReadiness:ReadinessResult|null = selected?readinessFor(selected):null;

  return (
    <div className="anim-in">
      <PageHead title="Delivery Intelligence Engine" sub="Rule-based Delivery Readiness Score (0–100) with risk classification & recommended actions" actions={<>
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold bg-[#FBF0DD] text-[#9E5E16] border border-[#9E5E16]/20 px-3 py-2 rounded-xl"><FlaskConical size={13}/> SIMULATED PREDICTIONS</span>
        <button className={btnGhost} onClick={()=>toast("Scored "+shipments.length+" shipments · model v1.4 rule-based")}><TrendingUp size={15}/> Re-score Network</button>
      </>}/>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5 mb-5">
        <Card className="p-4 flex items-center gap-3"><ScoreRing score={avg} size={54} color="#641E2B" label="AVG"/><div><div className="text-[11px] font-bold text-[#81736D] uppercase tracking-wider">Network Readiness</div><div className="font-display text-[22px] font-bold text-[#302421]">{avg}/100</div><div className="text-[10px] font-semibold text-[#81736D]">across {scored.length} shipments</div></div></Card>
        {[{l:"Low Risk",v:counts.low,c:"#256B45",i:ShieldCheck},{l:"Medium Risk",v:counts.med,c:"#A46214",i:AlertTriangle},{l:"High Risk",v:counts.high,c:"#A4232E",i:Bell}].map(k=>{const I=k.i; return (
          <Card key={k.l} className="p-4 flex items-center justify-between"><div><div className="text-[11px] font-bold text-[#81736D] uppercase tracking-wider">{k.l}</div><div className="font-display text-[24px] font-bold mt-1" style={{color:k.c}}>{k.v}</div><div className="text-[10px] text-[#81736D] font-semibold">shipments</div></div><div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{background:k.c+"18",color:k.c}}><I size={17}/></div></Card>
        );})}
      </div>

      <Card className="p-4 mb-5 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[220px] max-w-sm"><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search tracking ID, receiver, destination…" className={inputCls}/></div>
        <div className="flex gap-1.5 flex-wrap">{[{k:"All",c:"#49131F"},{k:"Low Risk",c:"#256B45"},{k:"Medium Risk",c:"#A46214"},{k:"High Risk",c:"#A4232E"}].map(f=><button key={f.k} onClick={()=>setRisk(f.k)} className={`px-3.5 py-2 rounded-full text-[11px] font-bold transition-all cursor-pointer ${risk===f.k?"text-[#FFFDF8] shadow-sm":"bg-[#F3ECE0] text-[#81736D] hover:bg-[#EAE0CE] hover:text-[#302421]"}`} style={risk===f.k?{background:f.c}:undefined}>{f.k}</button>)}</div>
        <div className="ml-auto flex items-center gap-2 text-[11px] font-semibold text-[#81736D]"><Gauge size={14}/> Readiness = weighted sum of 7 verified factors</div>
      </Card>

      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map(({s,r})=>{
          const weak=[...r.factors].sort((a,b)=>a.score-b.score).slice(0,3);
          return (
            <Card key={s.id} className="p-5 hover:border-[#B8757D]/60 hover:shadow-[0_8px_24px_rgba(73,19,31,0.08)] transition-all">
              <div className="flex items-start gap-3">
                <ScoreRing score={r.score} size={62} color={r.color}/>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap"><span className="mono text-[11px] font-bold text-[#641E2B]">{s.tracking}</span><span className="text-[9px] font-bold px-2 py-0.5 rounded-full" style={{background:r.color+"1a",color:r.color}}>{r.level.toUpperCase()}</span></div>
                  <div className="text-[12px] font-bold text-[#302421] mt-1 truncate">{s.origin} → {s.destination}</div>
                  <div className="text-[11px] text-[#81736D] truncate">{s.receiver} · {s.service}</div>
                </div>
              </div>
              <div className="mt-3 space-y-1.5">
                {weak.map(f=>(
                  <div key={f.key}>
                    <div className="flex justify-between text-[10px] font-bold"><span className="text-[#81736D] truncate">{f.label}</span><span style={{color:f.score>=80?"#256B45":f.score>=55?"#A46214":"#A4232E"}}>{f.score}/{f.weight}</span></div>
                    <div className="h-1.5 bg-[#F3ECE0] rounded-full overflow-hidden"><div className="h-full rounded-full" style={{width:`${f.score}%`,background:f.score>=80?"#256B45":f.score>=55?"#A46214":"#A4232E"}}/></div>
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-[#302421]/80 mt-3 leading-snug line-clamp-2">{r.summary}</p>
              <div className="flex gap-2 mt-3">
                <button className={btnPrimary+" flex-1 justify-center !py-2 !text-[11px]"} onClick={()=>setSelected(s)}><Brain size={13}/> View breakdown</button>
                <button className={btnGhost+" !py-2 !px-3 !text-[11px]"} onClick={()=>onTrack(s.tracking)}><Navigation size={13}/> Track</button>
              </div>
            </Card>
          );
        })}
        {filtered.length===0 && <Card className="p-10 text-center col-span-full"><p className="text-[13px] text-[#81736D] font-medium">No shipments match this filter.</p></Card>}
      </div>

      {selected && selReadiness && (
        <div className="fixed inset-0 z-50 bg-[#302421]/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={()=>setSelected(null)}>
          <div className="bg-[#FFFDF8] border border-[#E8DED0] w-full max-w-2xl rounded-t-3xl sm:rounded-3xl max-h-[92vh] overflow-y-auto shadow-2xl anim-in" onClick={e=>e.stopPropagation()}>
            <div className="p-5 border-b border-[#E8DED0] flex items-start justify-between sticky top-0 bg-[#FFFDF8] z-10">
              <div><div className="mono text-[13px] font-bold text-[#641E2B]">{selected.tracking}</div><h3 className="font-display font-bold text-[19px] text-[#302421] mt-0.5">Delivery Readiness Breakdown</h3><div className="text-[12px] text-[#81736D]">{selected.origin} → {selected.destination} · {selected.receiver}</div></div>
              <button onClick={()=>setSelected(null)} className="p-2 rounded-xl hover:bg-[#F3ECE0] text-[#81736D] shrink-0"><X size={18}/></button>
            </div>
            <div className="p-5">
              <div className="flex items-center gap-4 bg-[#F8F3E9] border border-[#E8DED0] rounded-2xl p-4">
                <ScoreRing score={selReadiness.score} size={84} color={selReadiness.color} label="/100"/>
                <div className="flex-1">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#81736D]">Risk classification</div>
                  <div className="font-display text-[22px] font-bold" style={{color:selReadiness.color}}>{selReadiness.level}</div>
                  <div className="text-[11px] text-[#81736D] mt-1">Shipment ID: {selected.tracking.replace("SS360-","SHP-")} · {selected.service} · {selected.weight}</div>
                  <div className="h-2 bg-[#E8DED0] rounded-full mt-2 overflow-hidden"><div className="h-full rounded-full transition-all" style={{width:`${selReadiness.score}%`,background:selReadiness.color}}/></div>
                </div>
              </div>
              <div className="mt-5">
                <h4 className="font-display font-bold text-[14px] text-[#302421] mb-2.5 flex items-center gap-1.5"><Activity size={14} className="text-[#641E2B]"/> Factors affecting the score</h4>
                <div className="space-y-2.5">
                  {selReadiness.factors.map(f=>(
                    <div key={f.key} className="border border-[#E8DED0] bg-[#FFFFFF] rounded-xl p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[12px] font-bold text-[#302421]">{f.label}</span>
                        <span className="text-[11px] font-bold" style={{color:f.ok?"#256B45":"#A46214"}}>{f.score}/{f.weight} pts</span>
                      </div>
                      <div className="h-1.5 bg-[#F3ECE0] rounded-full mt-1.5 overflow-hidden"><div className="h-full rounded-full" style={{width:`${f.score}%`,background:f.ok?"#256B45":f.score>=55?"#A46214":"#A4232E"}}/></div>
                      <div className="text-[11px] text-[#81736D] mt-1.5">{f.note}</div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="mt-5">
                <h4 className="font-display font-bold text-[14px] text-[#302421] mb-2.5 flex items-center gap-1.5"><Sparkles size={14} className="text-[#641E2B]"/> Recommended actions</h4>
                <ol className="space-y-2">
                  {selReadiness.actions.map((a,i)=>(
                    <li key={i} className="flex gap-2.5 bg-[#F6ECEE]/70 border border-[#B8757D]/35 rounded-xl p-3 text-[12px] text-[#302421]"><span className="w-5 h-5 rounded-full bg-[#641E2B] text-[#FFFDF8] text-[10px] font-bold flex items-center justify-center shrink-0">{i+1}</span>{a}</li>
                  ))}
                </ol>
              </div>
              <div className="flex gap-2 flex-wrap mt-5">
                <button className={btnPrimary+" flex-1 justify-center"} onClick={()=>toast("Dispatch verification requested for "+selected.tracking)}><ShieldCheck size={15}/> Verify & Clear for Dispatch</button>
                <button className={btnGhost} onClick={()=>toast("Receiver availability request sent to "+selected.receiver)}><Bell size={15}/> Confirm Recipient</button>
                <button className={btnGhost} onClick={()=>{setSelected(null);onTrack(selected.tracking);}}><MapPin size={15}/> Track</button>
              </div>
              <div className="mt-4 flex items-start gap-2 text-[10px] text-[#9E5E16] bg-[#FBF0DD] border border-[#9E5E16]/25 rounded-xl p-3"><FlaskConical size={13} className="shrink-0 mt-0.5"/><span><b>Simulated prediction.</b> Readiness scores are produced by a transparent rule-based prototype using shipment attributes and demo history — not a production ML model.</span></div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
