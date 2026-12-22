"use client";
import { useState } from "react";
import { Upload, FileSpreadsheet, CheckCircle2, AlertTriangle, Truck, MapPin, Navigation, Phone, Star, Users, ArrowRight, Brain, TrendingUp, ShieldAlert, Route, Sparkles, RefreshCw, Download, Calendar, Clock } from "lucide-react";
import { Card, Badge, PageHead, btnPrimary, btnGhost, inputCls, labelCls } from "./ui";
import { drivers, hubs, exceptionsList, type Shipment } from "@/lib/data";

/* ---------- BULK UPLOAD ---------- */
export function BulkView({onImport,toast}:{onImport:(n:number)=>void;toast:(m:string)=>void}){
  const [phase,setPhase]=useState<"idle"|"parsing"|"done">("idle");
  const [drag,setDrag]=useState(false);
  const sample=[
    {shipper:"FreshMart Foods",receiver:"GreenLeaf Markets",origin:"Los Angeles, CA",dest:"Phoenix, AZ",weight:"18 kg",service:"Priority",status:"Valid"},
    {shipper:"Nova Electronics Ltd",receiver:"MobileHub Stores",origin:"Chicago, IL",dest:"Milwaukee, WI",weight:"22 kg",service:"Express",status:"Valid"},
    {shipper:"TechGear Solutions",receiver:"DataCenter One",origin:"San Jose, CA",dest:"Sacramento, CA",weight:"55 kg",service:"Standard",status:"Valid"},
    {shipper:"HomeGoods Plus",receiver:"Living Spaces",origin:"Houston, TX",dest:"Austin, TX",weight:"34 kg",service:"Standard",status:"Warning"},
    {shipper:"AutoParts Direct",receiver:"Summit Motors",origin:"Detroit, MI",dest:"Indianapolis, IN",weight:"120 kg",service:"Standard",status:"Valid"},
    {shipper:"PharmaCare Intl",receiver:"Wellness Pharmacy",origin:"Philadelphia, PA",dest:"Pittsburgh, PA",weight:"12 kg",service:"Priority",status:"Valid"},
  ];
  const start=()=>{ setPhase("parsing"); setTimeout(()=>setPhase("done"),1600); };
  return (
    <div className="anim-in max-w-5xl mx-auto">
      <PageHead title="Bulk Upload" sub="Import hundreds of shipments from CSV or Excel in seconds" actions={<button className={btnGhost} onClick={()=>toast("Template downloaded — bulk_upload_template.csv")}><Download size={15}/> Download Template</button>}/>
      <div className="grid lg:grid-cols-3 gap-5 items-start">
        <Card className="lg:col-span-2 p-6">
          <div onDragOver={e=>{e.preventDefault();setDrag(true);}} onDragLeave={()=>setDrag(false)} onDrop={e=>{e.preventDefault();setDrag(false);start();}} className={`border-2 border-dashed rounded-2xl p-10 text-center transition-all cursor-pointer ${drag?"border-[#641E2B] bg-[#F6ECEE]/70":"border-[#E8DED0] bg-[#F8F3E9]/50 hover:border-[#B8757D] hover:bg-[#F8F3E9]"}`} onClick={start}>
            <div className="w-14 h-14 rounded-2xl bg-[#F4E7E9] text-[#641E2B] flex items-center justify-center mx-auto"><Upload size={26}/></div>
            <h3 className="font-display font-bold text-[18px] text-[#302421] mt-4">Drop your file here</h3>
            <p className="text-[13px] text-[#81736D] mt-1">CSV, XLSX up to 5,000 rows · or click to browse</p>
            <button className={btnPrimary+" mt-4"}><FileSpreadsheet size={15}/> Browse Files</button>
            <p className="text-[11px] text-[#81736D] mt-3">Required columns: shipper, receiver, origin, destination, weight, service</p>
          </div>
          {phase==="parsing" && <div className="mt-5 bg-[#F6ECEE] border border-[#B8757D]/40 rounded-xl p-4 flex items-center gap-3 text-[13px] font-semibold text-[#49131F]"><RefreshCw size={16} className="animate-spin"/> Parsing file… validating addresses & weights…</div>}
          {phase==="done" && (
            <div className="mt-5 anim-in">
              <div className="flex items-center justify-between mb-3"><h4 className="font-display font-bold text-[15px] text-[#302421]">Preview — 248 rows detected</h4><span className="text-[11px] font-bold bg-[#E7F3EC] text-[#256B45] px-2.5 py-1 rounded-full">242 valid · 5 warnings · 1 error</span></div>
              <div className="overflow-x-auto border border-[#E8DED0] rounded-xl">
                <table className="w-full text-[12px] min-w-[560px]">
                  <thead><tr className="bg-[#F8F3E9] text-left text-[10px] uppercase tracking-wider text-[#81736D]"><th className="px-3 py-2.5 font-bold">Shipper</th><th className="px-3 py-2.5 font-bold">Receiver</th><th className="px-3 py-2.5 font-bold">Route</th><th className="px-3 py-2.5 font-bold">Weight</th><th className="px-3 py-2.5 font-bold">Service</th><th className="px-3 py-2.5 font-bold">Check</th></tr></thead>
                  <tbody>{sample.map((r,i)=>(
                    <tr key={i} className="border-t border-[#E8DED0]/60">
                      <td className="px-3 py-2.5 font-semibold text-[#302421]">{r.shipper}</td><td className="px-3 py-2.5 text-[#302421]">{r.receiver}</td>
                      <td className="px-3 py-2.5 text-[#81736D]">{r.origin} → {r.dest}</td><td className="px-3 py-2.5 text-[#302421]">{r.weight}</td><td className="px-3 py-2.5 text-[#302421]">{r.service}</td>
                      <td className="px-3 py-2.5">{r.status==="Valid"?<span className="inline-flex items-center gap-1 text-[#256B45] font-bold text-[11px]"><CheckCircle2 size={13}/> Valid</span>:<span className="inline-flex items-center gap-1 text-[#A46214] font-bold text-[11px]"><AlertTriangle size={13}/> Check weight</span>}</td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
              <div className="flex gap-2 mt-4 justify-end"><button className={btnGhost} onClick={()=>setPhase("idle")}>Cancel</button><button className={btnPrimary} onClick={()=>{onImport(248);toast("248 shipments imported successfully");setPhase("idle");}}><CheckCircle2 size={15}/> Import 248 Shipments</button></div>
            </div>
          )}
        </Card>
        <div className="space-y-4">
          <Card className="p-5">
            <h3 className="font-display font-bold text-[15px] text-[#302421] mb-3">Recent Uploads</h3>
            <div className="space-y-3">
              {[{f:"freshmart_may12.csv",n:248,t:"Today, 9:14 AM",s:"Completed"},{f:"nova_electronics.csv",n:186,t:"Yesterday",s:"Completed"},{f:"medsupply_batch.csv",n:92,t:"2 days ago",s:"Completed"}].map(u=>(
                <div key={u.f} className="flex items-center gap-3 p-3 rounded-xl bg-[#F8F3E9] border border-[#E8DED0]/70"><div className="w-9 h-9 rounded-lg bg-[#E7F3EC] text-[#256B45] flex items-center justify-center"><FileSpreadsheet size={16}/></div><div className="flex-1 min-w-0"><div className="text-[12px] font-bold text-[#302421] truncate">{u.f}</div><div className="text-[11px] text-[#81736D]">{u.n} rows · {u.t}</div></div><span className="text-[10px] font-bold text-[#256B45] bg-[#E7F3EC] px-2 py-1 rounded-full">{u.s}</span></div>
              ))}
            </div>
          </Card>
          <Card className="p-5 bg-gradient-to-br from-[#49131F] to-[#641E2B] text-[#F8F3E9] border-[#B8757D]/30">
            <Sparkles size={20} className="text-[#E6B89C]"/><h3 className="font-display font-bold text-[16px] text-[#FFFDF8] mt-2">AI Validation</h3><p className="text-[12px] text-[#F8F3E9]/85 mt-1 leading-relaxed">ShipSmart auto-corrects 94% of address errors and flags weight anomalies before import.</p>
          </Card>
        </div>
      </div>
    </div>
  );
}

/* ---------- DISPATCH ---------- */
export function DispatchView({shipments,toast}:{shipments:Shipment[];toast:(m:string)=>void}){
  const [assign,setAssign]=useState<Record<string,string>>({});
  const pending = shipments.filter(s=>s.status==="Pending"||s.status==="Processing"||s.driver.includes("Unassigned"));
  const routes = shipments.filter(s=>s.status==="In Transit"||s.status==="Out for Delivery");
  const available = drivers.filter(d=>d.status==="Available");
  return (
    <div className="anim-in">
      <PageHead title="Dispatch Management" sub="Assign drivers, optimize routes and manage linehauls" actions={<><button className={btnGhost} onClick={()=>toast("Route optimization started — ETA 30s")}><Route size={15}/> Optimize Routes</button><button className={btnPrimary} onClick={()=>toast("New dispatch created")}><Truck size={15}/> New Dispatch</button></>}/>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 mb-5">
        {[{l:"Awaiting Assignment",v:pending.length,c:"#A46214"},{l:"Active Routes",v:routes.length,c:"#641E2B"},{l:"Available Drivers",v:available.length,c:"#256B45"},{l:"Avg Load",v:"78%",c:"#7B2838"}].map(c=>(
          <Card key={c.l} className="p-4"><div className="text-[11px] font-bold text-[#81736D] uppercase tracking-wider">{c.l}</div><div className="font-display text-[24px] font-bold mt-1" style={{color:c.c}}>{c.v}</div></Card>
        ))}
      </div>
      <div className="grid lg:grid-cols-2 gap-5 items-start">
        <Card className="overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E8DED0] flex justify-between items-center bg-[#F8F3E9]/50"><h3 className="font-display font-bold text-[16px] text-[#302421]">Unassigned Shipments</h3><span className="text-[11px] font-bold bg-[#FBF0DD] text-[#9E5E16] px-2.5 py-1 rounded-full">{pending.length} PENDING</span></div>
          <div className="divide-y divide-[#E8DED0]/60">
            {pending.map(s=>(
              <div key={s.id} className="p-4 hover:bg-[#F8F3E9]/55 transition-colors">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0"><span className="mono text-[12px] font-bold text-[#641E2B]">{s.tracking}</span><div className="text-[13px] font-bold text-[#302421] mt-0.5 truncate">{s.shipper} → {s.receiver}</div><div className="text-[11px] text-[#81736D] mt-0.5">{s.origin} → {s.destination} · {s.weight} · {s.service}</div></div>
                  <Badge status={s.status}/>
                </div>
                <div className="flex gap-2 mt-3">
                  <select value={assign[s.id]||""} onChange={e=>setAssign({...assign,[s.id]:e.target.value})} className={inputCls+" !py-2 flex-1"}>
                    <option value="">Select driver…</option>
                    {drivers.map(d=><option key={d.id} value={d.name}>{d.name} — {d.vehicle} ({d.status})</option>)}
                  </select>
                  <button disabled={!assign[s.id]} onClick={()=>toast(s.tracking+" assigned to "+assign[s.id])} className="px-3.5 py-2 rounded-xl bg-[#49131F] text-[#F8F3E9] text-[12px] font-semibold disabled:opacity-40 hover:bg-[#641E2B] transition shrink-0 cursor-pointer">Assign</button>
                </div>
              </div>
            ))}
            {pending.length===0 && <div className="p-8 text-center text-[13px] text-[#81736D] font-medium">All shipments assigned 🎉</div>}
          </div>
        </Card>
        <Card className="overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E8DED0] bg-[#F8F3E9]/50"><h3 className="font-display font-bold text-[16px] text-[#302421]">Active Routes</h3></div>
          <div className="divide-y divide-[#E8DED0]/60">
            {routes.map(s=>(
              <div key={s.id} className="p-4 hover:bg-[#F8F3E9]/55 transition-colors">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-full bg-[#F4E7E9] text-[#641E2B] flex items-center justify-center shrink-0"><Truck size={16}/></div>
                    <div className="min-w-0"><div className="text-[13px] font-bold text-[#302421] truncate">{s.driver}</div><div className="text-[11px] text-[#81736D] truncate">{s.origin} → {s.destination}</div></div>
                  </div>
                  <div className="text-right shrink-0"><Badge status={s.status}/><div className="text-[11px] text-[#81736D] mt-1 font-medium">{s.eta}</div></div>
                </div>
                <div className="mt-3 flex items-center gap-2"><div className="flex-1 h-1.5 bg-[#F3ECE0] rounded-full overflow-hidden"><div className="h-full bg-[#641E2B] rounded-full" style={{width:`${s.progress}%`}}/></div><span className="text-[11px] font-bold text-[#81736D]">{s.progress}%</span></div>
                <div className="flex gap-2 mt-3">
                  <button className="flex-1 py-2 rounded-lg bg-[#F8F3E9] border border-[#E8DED0] hover:bg-[#FFFFFF] text-[11px] font-bold text-[#49131F] transition flex items-center justify-center gap-1.5 cursor-pointer" onClick={()=>toast("Calling "+s.driver+"…")}><Phone size={12}/> Call</button>
                  <button className="flex-1 py-2 rounded-lg bg-[#F8F3E9] border border-[#E8DED0] hover:bg-[#FFFFFF] text-[11px] font-bold text-[#49131F] transition flex items-center justify-center gap-1.5 cursor-pointer" onClick={()=>toast("Live location shared with receiver")}><Navigation size={12}/> Share Live</button>
                  <button className="flex-1 py-2 rounded-lg bg-[#F8F3E9] border border-[#E8DED0] hover:bg-[#FFFFFF] text-[11px] font-bold text-[#49131F] transition flex items-center justify-center gap-1.5 cursor-pointer" onClick={()=>toast("Route re-optimized — saves 18 min")}><Route size={12}/> Re-route</button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

/* ---------- DRIVERS ---------- */
export function DriversView({toast}:{toast:(m:string)=>void}){
  const [q,setQ]=useState("");
  const list=drivers.filter(d=>d.name.toLowerCase().includes(q.toLowerCase())||d.hub.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="anim-in">
      <PageHead title="Driver Management" sub="168 drivers · 142 active today · Fleet-wide rating 4.8★" actions={<button className={btnPrimary} onClick={()=>toast("Driver onboarding form sent")}><Users size={15}/> Add Driver</button>}/>
      <div className="flex gap-3 mb-5 flex-wrap">
        <div className="relative flex-1 min-w-[220px] max-w-sm"><input value={q} onChange={e=>setQ(e.target.value)} placeholder="Search driver or hub…" className={inputCls}/></div>
        {["All","On Route","Available","Loading"].map(f=><button key={f} className="px-3.5 py-2 rounded-xl bg-[#FFFDF8] border border-[#E8DED0] text-[12px] font-bold text-[#302421] hover:border-[#641E2B]/50 transition cursor-pointer">{f}</button>)}
      </div>
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {list.map(d=>(
          <Card key={d.id} className="p-5 hover:border-[#B8757D]/60 hover:shadow-[0_8px_24px_rgba(73,19,31,0.08)] transition-all group">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full flex items-center justify-center text-[#FFFDF8] text-[13px] font-bold" style={{background:d.color}}>{d.avatar}</div>
                <div><div className="font-bold text-[14px] text-[#302421]">{d.name}</div><div className="text-[11px] text-[#81736D] font-medium">{d.vehicle}</div></div>
              </div>
              <span className={`text-[10px] font-bold px-2 py-1 rounded-full ${d.status==="On Route"?"bg-[#F4E7E9] text-[#641E2B]":d.status==="Available"?"bg-[#E7F3EC] text-[#256B45]":"bg-[#FBF0DD] text-[#9E5E16]"}`}>{d.status.toUpperCase()}</span>
            </div>
            <div className="grid grid-cols-3 gap-2 mt-4 text-center">
              <div className="bg-[#F8F3E9] rounded-xl py-2"><div className="font-bold text-[13px] text-[#302421] flex items-center justify-center gap-1"><Star size={11} className="text-[#A46214] fill-[#A46214]"/>{d.rating}</div><div className="text-[9px] text-[#81736D] font-bold uppercase">Rating</div></div>
              <div className="bg-[#F8F3E9] rounded-xl py-2"><div className="font-bold text-[13px] text-[#302421]">{d.deliveries.toLocaleString()}</div><div className="text-[9px] text-[#81736D] font-bold uppercase">Deliveries</div></div>
              <div className="bg-[#F8F3E9] rounded-xl py-2"><div className="font-bold text-[13px] text-[#302421]">{d.onTime}%</div><div className="text-[9px] text-[#81736D] font-bold uppercase">On-time</div></div>
            </div>
            <div className="mt-3 space-y-1 text-[11px] text-[#81736D] font-medium">
              <div className="flex justify-between"><span>Plate</span><span className="mono font-bold text-[#302421]">{d.plate}</span></div>
              <div className="flex justify-between"><span>Hub</span><span className="font-bold text-[#302421]">{d.hub}</span></div>
              <div className="flex justify-between"><span>Trips today</span><span className="font-bold text-[#302421]">{d.trips}</span></div>
              <div className="flex justify-between"><span>Earnings (wk)</span><span className="font-bold text-[#256B45]">{d.earnings}</span></div>
            </div>
            <div className="flex gap-2 mt-4">
              <button className="flex-1 py-2 rounded-lg bg-[#F8F3E9] border border-[#641E2B]/25 hover:border-[#641E2B] text-[#49131F] text-[11px] font-bold transition cursor-pointer" onClick={()=>toast("Opening profile for "+d.name)}>Profile</button>
              <button className="flex-1 py-2 rounded-lg bg-[#49131F] hover:bg-[#641E2B] text-[#F8F3E9] text-[11px] font-semibold transition cursor-pointer" onClick={()=>toast("Message sent to "+d.name)}>Message</button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

/* ---------- HUBS ---------- */
export function HubsView({toast}:{toast:(m:string)=>void}){
  return (
    <div className="anim-in">
      <PageHead title="Hub Operations" sub="6 regional hubs · Real-time capacity & throughput" actions={<button className={btnPrimary} onClick={()=>toast("Hub capacity report exported")}><Download size={15}/> Export Report</button>}/>
      <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {hubs.map(h=>(
          <Card key={h.code} className="p-5 hover:border-[#B8757D]/60 transition">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3"><div className="w-11 h-11 rounded-xl bg-[#49131F] text-[#F8F3E9] flex items-center justify-center font-bold text-[12px]">{h.code}</div><div><div className="font-display font-bold text-[15px] text-[#302421]">{h.name}</div><div className="text-[11px] text-[#81736D]">{h.city}</div></div></div>
              <span className={`text-[10px] font-bold px-2 py-1 rounded-full ${h.status==="Normal"?"bg-[#E7F3EC] text-[#256B45]":h.status==="Busy"?"bg-[#FBF0DD] text-[#9E5E16]":"bg-[#FBE8EA] text-[#A4232E]"}`}>{h.status.toUpperCase()}</span>
            </div>
            <div className="mt-4">
              <div className="flex justify-between text-[11px] font-bold text-[#81736D] mb-1.5"><span>Capacity utilization</span><span style={{color:h.capacity>85?"#A4232E":h.capacity>70?"#A46214":"#256B45"}}>{h.capacity}%</span></div>
              <div className="h-2.5 bg-[#F3ECE0] rounded-full overflow-hidden"><div className="h-full rounded-full" style={{width:`${h.capacity}%`,background:h.capacity>85?"#A4232E":h.capacity>70?"#A46214":"#256B45"}}/></div>
            </div>
            <div className="grid grid-cols-3 gap-2 mt-4 text-center">
              <div className="bg-[#F8F3E9] rounded-xl py-2.5"><div className="font-bold text-[14px] text-[#302421]">{h.inbound.toLocaleString()}</div><div className="text-[9px] text-[#81736D] font-bold uppercase">Inbound</div></div>
              <div className="bg-[#F8F3E9] rounded-xl py-2.5"><div className="font-bold text-[14px] text-[#302421]">{h.outbound.toLocaleString()}</div><div className="text-[9px] text-[#81736D] font-bold uppercase">Outbound</div></div>
              <div className="bg-[#F8F3E9] rounded-xl py-2.5"><div className="font-bold text-[14px] text-[#302421]">{h.staff}</div><div className="text-[9px] text-[#81736D] font-bold uppercase">Staff</div></div>
            </div>
            <div className="flex items-center justify-between mt-4 pt-3 border-t border-[#E8DED0] text-[11px] font-semibold text-[#81736D]"><span className="flex items-center gap-1"><Clock size={12}/> Avg dwell: {h.delay}</span><button className="text-[#641E2B] font-bold" onClick={()=>toast("Opening "+h.name+" operations board")}>Open Board →</button></div>
          </Card>
        ))}
      </div>
      <Card className="mt-4 p-5">
        <h3 className="font-display font-bold text-[16px] text-[#302421] mb-3">Network Flow — Today</h3>
        <div className="flex flex-wrap items-center gap-2 text-[12px] font-semibold text-[#302421]">
          {["Chicago","Los Angeles","Atlanta","New York","Houston","Denver"].map((c,i,arr)=>(
            <span key={c} className="flex items-center gap-2"><span className="bg-[#F8F3E9] border border-[#E8DED0] px-3 py-1.5 rounded-full">{c}</span>{i<arr.length-1 && <ArrowRight size={13} className="text-[#B8757D]"/>}</span>
          ))}
        </div>
        <p className="text-[12px] text-[#81736D] mt-3">Cross-dock transfers: 342 · Sortation accuracy: 99.2% · Dock doors active: 48/52</p>
      </Card>
    </div>
  );
}

/* ---------- INTELLIGENCE ---------- */
export function IntelligenceView({toast}:{toast:(m:string)=>void}){
  const insights=[
    {icon:TrendingUp,c:"#256B45",t:"Demand surge predicted",d:"Chicago → Dallas lane volume expected +22% this Friday. Pre-position 4 additional vehicles.",tag:"Forecast"},
    {icon:ShieldAlert,c:"#A46214",t:"Delay risk: I-55 corridor",d:"Weather + congestion model flags 68% delay probability for SS360-88421. Reroute via I-57 saves 14 min.",tag:"Risk"},
    {icon:Route,c:"#641E2B",t:"Route optimization available",d:"Re-sequencing 12 stops on the LA route cuts 47 km and 38 minutes. Apply with one click.",tag:"Optimization"},
    {icon:Sparkles,c:"#7B2838",t:"Customer churn signal",d:"Atlas Retail Group delivery satisfaction dipped 3 pts. Proactive credit of $120 recommended.",tag:"AI Insight"},
  ];
  const risks=[
    {lane:"Chicago → Dallas",score:68,level:"High",c:"#A4232E"},
    {lane:"LA → Phoenix",score:34,level:"Medium",c:"#A46214"},
    {lane:"NYC → Boston",score:22,level:"Low",c:"#256B45"},
    {lane:"Atlanta → Charlotte",score:41,level:"Medium",c:"#A46214"},
    {lane:"Houston → Austin",score:15,level:"Low",c:"#256B45"},
  ];
  return (
    <div className="anim-in">
      <PageHead title="Delivery Intelligence" sub="AI-powered predictions, risk scoring & route optimization" actions={<button className={btnPrimary} onClick={()=>toast("AI model retrained on latest 30 days of data")}><Brain size={15}/> Retrain Model</button>}/>
      <div className="grid lg:grid-cols-3 gap-5 items-start">
        <div className="lg:col-span-2 space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            {insights.map((x,i)=>{
              const I=x.icon;
              return <Card key={i} className="p-5 hover:border-[#B8757D]/60 transition">
                <div className="flex items-start justify-between"><div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{background:x.c+"18",color:x.c}}><I size={18}/></div><span className="text-[10px] font-bold px-2 py-1 rounded-full bg-[#F3ECE0] text-[#81736D]">{x.tag.toUpperCase()}</span></div>
                <h4 className="font-display font-bold text-[15px] text-[#302421] mt-3">{x.t}</h4><p className="text-[12px] text-[#81736D] leading-relaxed mt-1">{x.d}</p>
                <button className="mt-3 text-[12px] font-bold text-[#641E2B] hover:text-[#49131F] cursor-pointer" onClick={()=>toast("Insight applied — action logged")}>Apply recommendation →</button>
              </Card>;
            })}
          </div>
          <Card className="p-5">
            <h3 className="font-display font-bold text-[16px] text-[#302421] mb-1">Predicted On-Time Performance</h3><p className="text-[12px] text-[#81736D] mb-4">Next 7 days · Model confidence 94%</p>
            <div className="flex items-end gap-2 h-[140px]">
              {[94,96,95,97,93,96,98].map((v,i)=>(
                <div key={i} className="flex-1 flex flex-col items-center gap-2"><div className="w-full max-w-[36px] rounded-t-lg" style={{height:`${v}%`,background:i===4?"#B8757D":"#641E2B"}}/><span className="text-[10px] font-bold text-[#81736D]">{["Wed","Thu","Fri","Sat","Sun","Mon","Tue"][i]}</span><span className="text-[11px] font-bold text-[#302421]">{v}%</span></div>
              ))}
            </div>
          </Card>
        </div>
        <div className="space-y-4">
          <Card className="p-5">
            <h3 className="font-display font-bold text-[15px] text-[#302421] mb-3">Lane Risk Scores</h3>
            <div className="space-y-3.5">
              {risks.map(r=>(
                <div key={r.lane}><div className="flex justify-between text-[12px] mb-1.5"><span className="font-semibold text-[#302421]">{r.lane}</span><span className="font-bold" style={{color:r.c}}>{r.score}% · {r.level}</span></div><div className="h-2 bg-[#F3ECE0] rounded-full overflow-hidden"><div className="h-full rounded-full" style={{width:`${r.score}%`,background:r.c}}/></div></div>
              ))}
            </div>
          </Card>
          <Card className="p-5 bg-gradient-to-br from-[#49131F] to-[#641E2B] text-[#F8F3E9] border-[#B8757D]/30">
            <Brain size={22} className="text-[#E6B89C]"/><h3 className="font-display font-bold text-[16px] text-[#FFFDF8] mt-2">Ask ShipSmart AI</h3>
            <input placeholder="e.g. Which lane needs more drivers?" className="w-full mt-3 px-3.5 py-2.5 rounded-xl bg-[#360C15]/55 border border-[#B8757D]/35 placeholder:text-[#E6C5C9]/70 text-[12px] text-[#FFFDF8]" onKeyDown={e=>{if(e.key==="Enter")toast("AI: Add 3 drivers to Chicago → Dallas for Friday peak.");}}/>
            <p className="text-[11px] text-[#E6D6D0]/80 mt-2">Press Enter to query the intelligence engine.</p>
          </Card>
          <Card className="p-5">
            <h3 className="font-display font-bold text-[15px] text-[#302421] mb-3">Model Health</h3>
            <div className="space-y-2 text-[12px]">
              <div className="flex justify-between"><span className="text-[#81736D]">ETA accuracy</span><span className="font-bold text-[#256B45]">±18 min</span></div>
              <div className="flex justify-between"><span className="text-[#81736D]">Address match</span><span className="font-bold text-[#302421]">99.4%</span></div>
              <div className="flex justify-between"><span className="text-[#81736D]">Fraud detection</span><span className="font-bold text-[#302421]">0.02%</span></div>
              <div className="flex justify-between"><span className="text-[#81736D]">Last retrain</span><span className="font-bold text-[#302421]">2 hrs ago</span></div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

/* ---------- EXCEPTIONS ---------- */
export function ExceptionsView({toast}:{toast:(m:string)=>void}){
  const [items,setItems]=useState(exceptionsList);
  const resolve=(id:number)=>{ setItems(items.map(x=>x.id===id?{...x,status:"Resolved"}:x)); toast("Exception resolved and logged"); };
  const sevColor=(s:string)=>s==="High"?"#A4232E":s==="Medium"?"#A46214":"#81736D";
  return (
    <div className="anim-in">
      <PageHead title="Exceptions & Returns" sub={`${items.filter(i=>i.status!=="Resolved").length} open exceptions · SLA: resolve within 24h`} actions={<button className={btnPrimary} onClick={()=>toast("New exception reported")}><AlertTriangle size={15}/> Report Exception</button>}/>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        {[{l:"Open",v:items.filter(i=>i.status==="Open").length,c:"#A4232E"},{l:"In Review",v:items.filter(i=>i.status==="In Review").length,c:"#A46214"},{l:"Resolved (7d)",v:items.filter(i=>i.status==="Resolved").length+18,c:"#256B45"},{l:"Return Rate",v:"1.9%",c:"#641E2B"}].map(c=>(
          <Card key={c.l} className="p-4"><div className="text-[11px] font-bold text-[#81736D] uppercase tracking-wider">{c.l}</div><div className="font-display text-[24px] font-bold mt-1" style={{color:c.c}}>{c.v}</div></Card>
        ))}
      </div>
      <div className="space-y-3">
        {items.map(x=>(
          <Card key={x.id} className="p-5 flex flex-wrap items-center gap-4 hover:border-[#B8757D]/60 transition">
            <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0" style={{background:sevColor(x.severity)+"18",color:sevColor(x.severity)}}><AlertTriangle size={19}/></div>
            <div className="flex-1 min-w-[220px]">
              <div className="flex items-center gap-2 flex-wrap"><span className="font-bold text-[14px] text-[#302421]">{x.type}</span><span className="text-[10px] font-bold px-2 py-0.5 rounded-full" style={{background:sevColor(x.severity)+"18",color:sevColor(x.severity)}}>{x.severity.toUpperCase()}</span><span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${x.status==="Resolved"?"bg-[#E7F3EC] text-[#256B45]":x.status==="In Review"?"bg-[#FBF0DD] text-[#9E5E16]":"bg-[#FBE8EA] text-[#A4232E]"}`}>{x.status.toUpperCase()}</span></div>
              <div className="text-[12px] text-[#81736D] mt-1">{x.desc}</div>
              <div className="text-[11px] text-[#81736D] font-semibold mt-1 flex items-center gap-3"><span className="mono text-[#641E2B]">{x.tracking}</span><span className="flex items-center gap-1"><MapPin size={11}/>{x.location}</span><span className="flex items-center gap-1"><Calendar size={11}/>{x.date}</span></div>
            </div>
            {x.status!=="Resolved" ? <div className="flex gap-2"><button className={btnGhost+" !py-2"} onClick={()=>toast(x.action+" initiated for "+x.tracking)}>{x.action}</button><button className="px-4 py-2 rounded-xl bg-[#256B45] hover:bg-[#1E5637] text-[#FFFDF8] text-[13px] font-semibold transition" onClick={()=>resolve(x.id)}>Resolve</button></div> : <span className="inline-flex items-center gap-1.5 text-[#256B45] font-bold text-[12px]"><CheckCircle2 size={15}/> Resolved</span>}
          </Card>
        ))}
      </div>
    </div>
  );
}

/* ---------- REPORTS ---------- */
export function ReportsView({toast}:{toast:(m:string)=>void}){
  const [range,setRange]=useState("Last 30 days");
  return (
    <div className="anim-in">
      <PageHead title="Reports & Analytics" sub="Performance insights across the entire network" actions={<><select value={range} onChange={e=>setRange(e.target.value)} className={inputCls+" !w-auto"}><option>Last 7 days</option><option>Last 30 days</option><option>Last quarter</option><option>Year to date</option></select><button className={btnPrimary} onClick={()=>toast("Report exported — "+range+".pdf")}><Download size={15}/> Export Report</button></>}/>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        {[{l:"Revenue ("+range+")",v:"$2.84M",d:"+14.2%",c:"#256B45"},{l:"Cost per Shipment",v:"$18.40",d:"-4.1%",c:"#256B45"},{l:"Avg Delivery Time",v:"1.8 days",d:"-0.3d",c:"#641E2B"},{l:"Customer Satisfaction",v:"4.8 / 5.0",d:"+0.2",c:"#7B2838"}].map(c=>(
          <Card key={c.l} className="p-4"><div className="text-[11px] font-bold text-[#81736D] uppercase tracking-wider">{c.l}</div><div className="flex items-baseline gap-2 mt-1"><span className="font-display text-[22px] font-bold text-[#302421]">{c.v}</span><span className="text-[11px] font-bold" style={{color:c.c}}>{c.d}</span></div></Card>
        ))}
      </div>
      <div className="grid lg:grid-cols-2 gap-4 items-start">
        <Card className="p-5">
          <h3 className="font-display font-bold text-[16px] text-[#302421] mb-4">Revenue by Service Level</h3>
          <div className="space-y-4">
            {[{l:"Express",v:1240000,c:"#641E2B",p:44},{l:"Priority",v:980000,c:"#B8757D",p:34},{l:"Standard",v:620000,c:"#256B45",p:22}].map(r=>(
              <div key={r.l}><div className="flex justify-between text-[13px] mb-1.5"><span className="font-semibold text-[#302421]">{r.l}</span><span className="font-bold text-[#302421]">${(r.v/1000000).toFixed(2)}M · {r.p}%</span></div><div className="h-3 bg-[#F3ECE0] rounded-full overflow-hidden"><div className="h-full rounded-full" style={{width:`${r.p}%`,background:r.c}}/></div></div>
            ))}
          </div>
          <div className="mt-5 pt-4 border-t border-[#E8DED0] grid grid-cols-3 gap-2 text-center text-[11px] font-semibold text-[#81736D]"><div><div className="font-bold text-[14px] text-[#302421]">12,847</div>Shipments</div><div><div className="font-bold text-[14px] text-[#302421]">96.4%</div>On-time</div><div><div className="font-bold text-[14px] text-[#302421]">4.8★</div>CSAT</div></div>
        </Card>
        <Card className="p-5">
          <h3 className="font-display font-bold text-[16px] text-[#302421] mb-4">Top Shippers by Volume</h3>
          <div className="space-y-3">
            {[{n:"Nova Electronics Ltd",v:2840,r:"$412K"},{n:"FreshMart Foods",v:2210,r:"$318K"},{n:"MedSupply Co.",v:1840,r:"$264K"},{n:"Atlas Retail Group",v:1520,r:"$201K"},{n:"TechGear Solutions",v:1180,r:"$176K"}].map((s,i)=>(
              <div key={s.n} className="flex items-center gap-3 p-3 rounded-xl hover:bg-[#F8F3E9] transition cursor-pointer" onClick={()=>toast("Opening shipper analytics for "+s.n)}>
                <span className="w-7 h-7 rounded-full bg-[#49131F] text-[#F8F3E9] text-[11px] font-bold flex items-center justify-center shrink-0">{i+1}</span>
                <div className="flex-1 min-w-0"><div className="text-[13px] font-bold text-[#302421] truncate">{s.n}</div><div className="text-[11px] text-[#81736D]">{s.v.toLocaleString()} shipments</div></div>
                <span className="font-bold text-[13px] text-[#256B45]">{s.r}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
      <Card className="mt-4 p-5">
        <h3 className="font-display font-bold text-[16px] text-[#302421] mb-3">Scheduled Reports</h3>
        <div className="grid sm:grid-cols-3 gap-3">
          {[{t:"Daily Operations Digest",d:"Every day at 7:00 AM · Email + Slack"},{t:"Weekly Performance Review",d:"Mondays at 9:00 AM · Email"},{t:"Monthly Executive Summary",d:"1st of month · PDF + Dashboard"}].map(r=>(
            <div key={r.t} className="border border-[#E8DED0] bg-[#FFFFFF] rounded-2xl p-4 hover:border-[#B8757D]/60 transition"><div className="font-bold text-[13px] text-[#302421]">{r.t}</div><div className="text-[11px] text-[#81736D] mt-1">{r.d}</div><button className="mt-3 text-[11px] font-bold text-[#641E2B]" onClick={()=>toast("Report settings opened")}>Configure →</button></div>
          ))}
        </div>
      </Card>
    </div>
  );
}

/* ---------- SETTINGS ---------- */
export function SettingsView({toast}:{toast:(m:string)=>void}){
  const [toggles,setToggles]=useState({email:true,sms:true,push:true,ai:true,autoAssign:false,proof:true});
  const roles=[
    {r:"Shippers",d:"Create & manage their own shipments",n:42,c:"#641E2B"},
    {r:"Receivers",d:"Track deliveries & sign POD",n:128,c:"#256B45"},
    {r:"Dispatchers",d:"Assign drivers & optimize routes",n:14,c:"#7B2838"},
    {r:"Drivers",d:"Mobile app — routes, POD, earnings",n:168,c:"#A46214"},
    {r:"Hub Operators",d:"Sortation, dock & capacity",n:36,c:"#49131F"},
    {r:"Operations Managers",d:"Full network visibility & reports",n:8,c:"#A4232E"},
  ];
  const tg=(k:keyof typeof toggles)=>(<button onClick={()=>setToggles({...toggles,[k]:!toggles[k]})} className={`w-11 h-6 rounded-full transition relative shrink-0 cursor-pointer ${toggles[k]?"bg-[#641E2B]":"bg-[#DFD2BC]"}`}><span className={`absolute top-0.5 w-5 h-5 rounded-full bg-[#FFFDF8] shadow transition-all ${toggles[k]?"left-[22px]":"left-0.5"}`}/></button>);
  return (
    <div className="anim-in max-w-5xl mx-auto">
      <PageHead title="Settings" sub="Organization, users, notifications & integrations" actions={<button className={btnPrimary} onClick={()=>toast("Settings saved successfully")}><CheckCircle2 size={15}/> Save Changes</button>}/>
      <div className="grid lg:grid-cols-2 gap-5 items-start">
        <Card className="p-6">
          <h3 className="font-display font-bold text-[17px] text-[#302421] mb-4">Organization Profile</h3>
          <div className="space-y-4">
            <div><label className={labelCls}>Company Name</label><input className={inputCls} defaultValue="ShipSmart Logistics Inc."/></div>
            <div className="grid grid-cols-2 gap-4">
              <div><label className={labelCls}>Support Email</label><input className={inputCls} defaultValue="ops@shipsmart360.com"/></div>
              <div><label className={labelCls}>Phone</label><input className={inputCls} defaultValue="+1 (800) 555-0199"/></div>
            </div>
            <div><label className={labelCls}>Headquarters</label><input className={inputCls} defaultValue="500 W Madison St, Chicago, IL 60661"/></div>
            <div className="grid grid-cols-2 gap-4">
              <div><label className={labelCls}>Default Service</label><select className={inputCls}><option>Standard</option><option>Express</option><option>Priority</option></select></div>
              <div><label className={labelCls}>Currency</label><select className={inputCls}><option>USD ($)</option><option>EUR (€)</option><option>GBP (£)</option></select></div>
            </div>
          </div>
        </Card>
        <div className="space-y-4">
          <Card className="p-6">
            <h3 className="font-display font-bold text-[17px] text-[#302421] mb-4">User Roles & Access</h3>
            <div className="space-y-3">
              {roles.map(r=>(
                <div key={r.r} className="flex items-center gap-3 p-3 rounded-xl bg-[#F8F3E9] border border-[#E8DED0]/70 hover:bg-[#F3ECE0] transition cursor-pointer" onClick={()=>toast("Managing "+r.r+" permissions")}>
                  <div className="w-9 h-9 rounded-lg flex items-center justify-center text-[#FFFDF8] shrink-0" style={{background:r.c}}><Users size={15}/></div>
                  <div className="flex-1 min-w-0"><div className="text-[13px] font-bold text-[#302421]">{r.r}</div><div className="text-[11px] text-[#81736D] truncate">{r.d}</div></div>
                  <span className="text-[12px] font-bold text-[#302421]">{r.n}</span>
                </div>
              ))}
            </div>
          </Card>
          <Card className="p-6">
            <h3 className="font-display font-bold text-[17px] text-[#302421] mb-4">Notifications & Automation</h3>
            <div className="space-y-3.5 text-[13px]">
              {([["email","Email notifications","Delivery updates & digests"],["sms","SMS alerts","Critical delays & failures"],["push","Push notifications","Mobile app alerts"],["ai","AI route optimization","Auto-apply smart routes"],["autoAssign","Auto-assign drivers","Nearest available driver"],["proof","Require proof of delivery","Signature + photo on every drop"]] as const).map(([k,l,d])=>(
                <div key={k} className="flex items-center justify-between gap-3"><div><div className="font-bold text-[#302421]">{l}</div><div className="text-[11px] text-[#81736D]">{d}</div></div>{tg(k)}</div>
              ))}
            </div>
          </Card>
          <Card className="p-6">
            <h3 className="font-display font-bold text-[17px] text-[#302421] mb-3">Integrations</h3>
            <div className="space-y-2.5">
              {[{n:"Shopify",s:"Connected"},{n:"WooCommerce",s:"Connected"},{n:"Slack",s:"Connected"},{n:"SAP ERP",s:"Not connected"}].map(x=>(
                <div key={x.n} className="flex items-center justify-between p-3 rounded-xl border border-[#E8DED0] bg-[#FFFFFF]"><span className="font-bold text-[13px] text-[#302421]">{x.n}</span><span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${x.s==="Connected"?"bg-[#E7F3EC] text-[#256B45]":"bg-[#F3ECE0] text-[#81736D]"}`}>{x.s.toUpperCase()}</span></div>
              ))}
            </div>
            <div className="mt-4 bg-[#F8F3E9] border border-[#E8DED0] rounded-xl p-3.5"><div className="text-[10px] font-bold uppercase tracking-wider text-[#81736D]">API Key</div><div className="mono text-[12px] font-bold text-[#302421] mt-1 flex justify-between items-center"><span>ss360_live_••••••••4f8a</span><button className="text-[#641E2B] hover:text-[#49131F] text-[11px] font-bold cursor-pointer" onClick={()=>toast("API key regenerated")}>Regenerate</button></div></div>
          </Card>
        </div>
      </div>
    </div>
  );
}
