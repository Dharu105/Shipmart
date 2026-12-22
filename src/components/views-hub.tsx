"use client";
import { useState } from "react";
import { Building2, ArrowRight, Clock, Download, ScanLine, Boxes, FileText, AlertTriangle, CheckCircle2, Plus, Lock, Truck, Search, FlaskConical, ArrowDownToLine, ArrowUpFromLine, Layers, ShieldAlert } from "lucide-react";
import { Card, PageHead, btnPrimary, btnGhost, inputCls, labelCls } from "./ui";
import { hubs } from "@/lib/data";
import { hubAlertsSeed, bagsSeed, manifestsSeed, inboundParcels, outboundParcels, type Bag, type Manifest, type HubAlert } from "@/lib/intel";

const TABS = [
  { id:"overview", label:"Overview", icon:Building2 },
  { id:"inbound", label:"Inbound", icon:ArrowDownToLine },
  { id:"outbound", label:"Outbound", icon:ArrowUpFromLine },
  { id:"scan", label:"Parcel Scanning", icon:ScanLine },
  { id:"bags", label:"Bag Management", icon:Boxes },
  { id:"manifests", label:"Manifests", icon:FileText },
  { id:"alerts", label:"Wrong-Hub Alerts", icon:ShieldAlert },
] as const;
type Tab = typeof TABS[number]["id"];

export function HubsView({toast,shipments}:{toast:(m:string)=>void;shipments?:any[]}){
  const [tab,setTab]=useState<Tab>("overview");
  const [bags,setBags]=useState<Bag[]>(bagsSeed);
  const [manifests,setManifests]=useState<Manifest[]>(manifestsSeed);
  const [alerts,setAlerts]=useState<HubAlert[]>(hubAlertsSeed);
  const [scanInput,setScanInput]=useState("");
  const [scanLog,setScanLog]=useState<{id:string;code:string;type:string;dock:string;time:string;ok:boolean}[]>([
    { id:"1", code:"SS360-88421", type:"Inbound sort", dock:"Dock 3", time:"11:58 AM", ok:true },
    { id:"2", code:"SS360-88379", type:"Hub arrival", dock:"Dock 2", time:"11:44 AM", ok:true },
    { id:"3", code:"SS360-88372", type:"Wrong hub", dock:"Dock 3", time:"11:31 AM", ok:false },
  ]);
  const [newBagDest,setNewBagDest]=useState("Dallas, TX");

  const scan=()=>{
    const code=scanInput.trim().toUpperCase();
    if(!code){ toast("Enter or scan a parcel barcode first"); return; }
    const known = [...inboundParcels,...outboundParcels].some(p=>p.tracking.toUpperCase()===code) || (shipments||[]).some((s:any)=>s.tracking.toUpperCase()===code);
    setScanLog([{ id:String(Date.now()), code, type:known?"Inbound sort":"Unknown parcel", dock:known?"Dock 3":"—", time:new Date().toLocaleTimeString("en-US",{hour:"2-digit",minute:"2-digit"}), ok:known },...scanLog].slice(0,8));
    toast(known?`Parcel ${code} scanned & added to outbound bag BAG-CHI-4471`:`${code} not found in today's manifest — flagged for manual review`);
    setScanInput("");
  };
  const createBag=()=>{
    const id=`BAG-CHI-${4500+bags.length}`;
    setBags([{id,destination:newBagDest,hub:"Chicago Hub",parcels:0,weightKg:0,status:"Open",seal:"—"},...bags]);
    toast(`Bag ${id} created for ${newBagDest} — start scanning parcels into it`);
  };
  const sealBag=(id:string)=>{
    setBags(bags.map(b=>b.id===id?{...b,status:"Sealed",seal:"SL-"+Math.floor(992400+Math.random()*900)}:b));
    toast(`Bag ${id} sealed — seal number recorded`);
  };
  const createManifest=()=>{
    const n=`MAN-2026-0512-0${manifests.length+1}`;
    setManifests([{id:n,origin:"Chicago Hub",destination:"Dallas Hub",parcels:0,weightKg:0,vehicle:"—",status:"Draft",createdAt:"Just now",seal:"—"},...manifests]);
    toast(`Manifest ${n} created as draft — assign a vehicle to lock it`);
  };
  const lockManifest=(id:string)=>{
    setManifests(manifests.map(m=>m.id===id?{...m,status:"Locked",seal:"MS-"+Math.floor(447200+Math.random()*900),parcels:m.parcels||120,vehicle:m.vehicle==="—"?"Truck IL-8842 · 53ft":m.vehicle}:m));
    toast(`Manifest ${id} locked & sealed — ready for departure`);
  };
  const resolveAlert=(id:number)=>{
    setAlerts(alerts.map(a=>a.id===id?{...a,status:"Resolved"}:a));
    toast("Wrong-hub alert resolved — corrective linehaul assigned");
  };
  const openAlerts=alerts.filter(a=>a.status==="Open").length;

  return (
    <div className="anim-in">
      <PageHead title="Hub Operations" sub="6 regional hubs · scanning, bags, manifests & wrong-hub control" actions={<>
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold bg-[#FBF0DD] text-[#9E5E16] border border-[#9E5E16]/20 px-3 py-2 rounded-xl"><FlaskConical size={13}/> SIMULATED SCANNERS</span>
        <button className={btnGhost} onClick={()=>toast("Hub capacity report exported (sample data)")}><Download size={15}/> Export Report</button>
      </>}/>

      <div className="flex gap-1.5 mb-5 overflow-x-auto pb-1">
        {TABS.map(t=>{const I=t.icon; return (
          <button key={t.id} onClick={()=>setTab(t.id)} className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[12px] font-bold whitespace-nowrap transition-all cursor-pointer ${tab===t.id?"bg-[#49131F] text-[#F8F3E9] shadow-sm":'bg-[#FFFDF8] border border-[#E8DED0] text-[#81736D] hover:border-[#B8757D]/60 hover:text-[#302421]'}`}>
            <I size={13}/>{t.label}{t.id==="alerts"&&openAlerts>0&&<span className="ml-0.5 text-[9px] font-bold bg-[#A4232E] text-[#FFFDF8] px-1.5 py-0.5 rounded-full">{openAlerts}</span>}
          </button>
        );})}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 mb-5">
        {[
          {l:"Inbound Today",v:"6,500",c:"#641E2B",i:ArrowDownToLine},
          {l:"Outbound Today",v:"6,297",c:"#7B2838",i:ArrowUpFromLine},
          {l:"Open Bags",v:bags.filter(b=>b.status==="Open").length,c:"#A46214",i:Boxes},
          {l:"Wrong-Hub Alerts",v:openAlerts,c:"#A4232E",i:AlertTriangle},
        ].map(k=>{const I=k.i;return <Card key={k.l} className="p-4 flex items-center justify-between"><div><div className="text-[11px] font-bold text-[#81736D] uppercase tracking-wider">{k.l}</div><div className="font-display text-[24px] font-bold mt-1" style={{color:k.c}}>{k.v}</div></div><div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{background:k.c+"18",color:k.c}}><I size={17}/></div></Card>;})}
      </div>

      {tab==="overview" && (
        <div className="space-y-4">
          <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {hubs.map(h=>(
              <Card key={h.code} className="p-5 hover:border-[#B8757D]/60 hover:shadow-[0_8px_24px_rgba(73,19,31,0.08)] transition-all">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3"><div className="w-11 h-11 rounded-xl bg-[#49131F] text-[#F8F3E9] flex items-center justify-center font-bold text-[12px]">{h.code}</div><div><div className="font-display font-bold text-[15px] text-[#302421]">{h.name}</div><div className="text-[11px] text-[#81736D]">{h.city}</div></div></div>
                  <span className={`text-[10px] font-bold px-2 py-1 rounded-full ${h.status==="Normal"?"bg-[#E7F3EC] text-[#256B45]":h.status==="Busy"?"bg-[#FBF0DD] text-[#9E5E16]":"bg-[#FBE8EA] text-[#A4232E]"}`}>{h.status.toUpperCase()}</span>
                </div>
                <div className="mt-4"><div className="flex justify-between text-[11px] font-bold text-[#81736D] mb-1.5"><span>Capacity utilization</span><span style={{color:h.capacity>85?"#A4232E":h.capacity>70?"#A46214":"#256B45"}}>{h.capacity}%</span></div><div className="h-2.5 bg-[#F3ECE0] rounded-full overflow-hidden"><div className="h-full rounded-full" style={{width:`${h.capacity}%`,background:h.capacity>85?"#A4232E":h.capacity>70?"#A46214":"#256B45"}}/></div></div>
                <div className="grid grid-cols-3 gap-2 mt-4 text-center">
                  <div className="bg-[#F8F3E9] border border-[#E8DED0]/60 rounded-xl py-2.5"><div className="font-bold text-[14px] text-[#302421]">{h.inbound.toLocaleString()}</div><div className="text-[9px] text-[#81736D] font-bold uppercase">Inbound</div></div>
                  <div className="bg-[#F8F3E9] border border-[#E8DED0]/60 rounded-xl py-2.5"><div className="font-bold text-[14px] text-[#302421]">{h.outbound.toLocaleString()}</div><div className="text-[9px] text-[#81736D] font-bold uppercase">Outbound</div></div>
                  <div className="bg-[#F8F3E9] border border-[#E8DED0]/60 rounded-xl py-2.5"><div className="font-bold text-[14px] text-[#302421]">{h.staff}</div><div className="text-[9px] text-[#81736D] font-bold uppercase">Staff</div></div>
                </div>
                <div className="flex items-center justify-between mt-4 pt-3 border-t border-[#E8DED0] text-[11px] font-semibold text-[#81736D]"><span className="flex items-center gap-1"><Clock size={12}/> Avg dwell: {h.delay}</span><button className="text-[#641E2B] hover:text-[#49131F] font-bold cursor-pointer" onClick={()=>{setTab("inbound");toast("Opening inbound board for "+h.name);}}>Open Board →</button></div>
              </Card>
            ))}
          </div>
          <Card className="p-5">
            <h3 className="font-display font-bold text-[16px] text-[#302421] mb-3">Network Flow — Today</h3>
            <div className="flex flex-wrap items-center gap-2 text-[12px] font-semibold text-[#302421]">{["Chicago","Los Angeles","Atlanta","New York","Houston","Denver"].map((c,i,arr)=>(<span key={c} className="flex items-center gap-2"><span className="bg-[#F8F3E9] border border-[#E8DED0] px-3 py-1.5 rounded-full">{c}</span>{i<arr.length-1&&<ArrowRight size={13} className="text-[#B8757D]"/>}</span>))}</div>
            <p className="text-[12px] text-[#81736D] mt-3">Cross-dock transfers: 342 · Sortation accuracy: 99.2% · Dock doors active: 48/52</p>
          </Card>
        </div>
      )}

      {tab==="inbound" && (
        <Card className="overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E8DED0] flex items-center justify-between"><h3 className="font-display font-bold text-[16px] text-[#302421]">Inbound Shipments</h3><span className="text-[11px] font-bold text-[#81736D]">Chicago Hub · Dock control</span></div>
          <div className="overflow-x-auto"><table className="w-full text-[12px] min-w-[640px]"><thead><tr className="text-left text-[10px] uppercase tracking-wider text-[#81736D] bg-[#F8F3E9]/85 border-b border-[#E8DED0]"><th className="px-5 py-2.5 font-bold">Tracking</th><th className="px-3 py-2.5 font-bold">Origin</th><th className="px-3 py-2.5 font-bold">Dock</th><th className="px-3 py-2.5 font-bold">Scans</th><th className="px-3 py-2.5 font-bold">Weight</th><th className="px-3 py-2.5 font-bold">SLA</th><th className="px-3 py-2.5 font-bold">Status</th></tr></thead>
            <tbody>{inboundParcels.map(p=>(
              <tr key={p.tracking} className="border-t border-[#E8DED0]/60 hover:bg-[#F8F3E9]/60"><td className="px-5 py-3 mono font-bold text-[#641E2B]">{p.tracking}</td><td className="px-3 py-3 text-[#302421]">{p.origin}</td><td className="px-3 py-3 text-[#302421]">{p.dock}</td><td className="px-3 py-3 text-[#302421]">{p.scans}</td><td className="px-3 py-3 text-[#302421]">{p.weight}</td><td className="px-3 py-3"><span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${p.sla==="On time"?"bg-[#E7F3EC] text-[#256B45]":p.sla==="At risk"?"bg-[#FBF0DD] text-[#9E5E16]":"bg-[#FBE8EA] text-[#A4232E]"}`}>{p.sla}</span></td><td className="px-3 py-3"><span className="text-[10px] font-bold bg-[#F3ECE0] text-[#302421] px-2 py-0.5 rounded-full">{p.status}</span></td></tr>
            ))}</tbody></table></div>
        </Card>
      )}

      {tab==="outbound" && (
        <Card className="overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E8DED0] flex items-center justify-between"><h3 className="font-display font-bold text-[16px] text-[#302421]">Outbound Shipments</h3><span className="text-[11px] font-bold text-[#81736D]">Linehaul loading board</span></div>
          <div className="overflow-x-auto"><table className="w-full text-[12px] min-w-[640px]"><thead><tr className="text-left text-[10px] uppercase tracking-wider text-[#81736D] bg-[#F8F3E9]/85 border-b border-[#E8DED0]"><th className="px-5 py-2.5 font-bold">Tracking</th><th className="px-3 py-2.5 font-bold">Destination</th><th className="px-3 py-2.5 font-bold">Route</th><th className="px-3 py-2.5 font-bold">Bags</th><th className="px-3 py-2.5 font-bold">Cutoff</th><th className="px-3 py-2.5 font-bold">Status</th><th className="px-3 py-2.5"/></tr></thead>
            <tbody>{outboundParcels.map(p=>(
              <tr key={p.tracking} className="border-t border-[#E8DED0]/60 hover:bg-[#F8F3E9]/60"><td className="px-5 py-3 mono font-bold text-[#641E2B]">{p.tracking}</td><td className="px-3 py-3 text-[#302421]">{p.dest}</td><td className="px-3 py-3 mono text-[#81736D]">{p.route}</td><td className="px-3 py-3 text-[#302421]">{p.bags}</td><td className="px-3 py-3 text-[#302421]">{p.cutoff}</td><td className="px-3 py-3"><span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${p.status==="Departed"?"bg-[#E7F3EC] text-[#256B45]":p.status==="Loading"?"bg-[#FBF0DD] text-[#9E5E16]":"bg-[#F4E7E9] text-[#641E2B]"}`}>{p.status.toUpperCase()}</span></td><td className="px-3 py-3"><button className="text-[10px] font-bold text-[#641E2B] hover:underline cursor-pointer" onClick={()=>toast("Loading confirmation recorded for "+p.tracking)}>Confirm load</button></td></tr>
            ))}</tbody></table></div>
        </Card>
      )}

      {tab==="scan" && (
        <div className="grid lg:grid-cols-2 gap-5 items-start">
          <Card className="p-5 sm:p-6">
            <h3 className="font-display font-bold text-[16px] text-[#302421] flex items-center gap-1.5"><ScanLine size={16} className="text-[#641E2B]"/> Parcel Scanning</h3>
            <p className="text-[12px] text-[#81736D] mt-1 mb-4">Scan or enter a parcel barcode to record a hub scan.</p>
            <div className="relative"><Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#81736D]"/><input value={scanInput} onChange={e=>setScanInput(e.target.value)} onKeyDown={e=>e.key==="Enter"&&scan()} placeholder="SS360-88421" className={inputCls+" pl-10 mono"}/></div>
            <div className="flex gap-2 mt-3">
              <button className={btnPrimary+" flex-1 justify-center"} onClick={scan}><ScanLine size={15}/> Record scan</button>
              <button className={btnGhost} onClick={()=>{setScanInput("SS360-88419");toast("Sample barcode loaded — press Record scan");}}>Load sample</button>
            </div>
            <div className="mt-4 bg-[#F8F3E9] border border-[#E8DED0] rounded-xl p-3.5 text-[11px] text-[#81736D] space-y-1">
              <div className="flex justify-between"><span>Scanner device</span><span className="font-bold text-[#302421]">Zebra DS2208 · Dock 3</span></div>
              <div className="flex justify-between"><span>Operator</span><span className="font-bold text-[#302421]">Hub Ops · Ava R.</span></div>
              <div className="flex justify-between"><span>Session</span><span className="font-bold text-[#256B45]">Active · simulated</span></div>
            </div>
            <div className="mt-3 bg-[#FBF0DD] border border-[#9E5E16]/25 rounded-xl p-3 text-[10px] text-[#9E5E16] flex gap-2"><FlaskConical size={12} className="shrink-0 mt-0.5"/>Scanner integration is simulated — scans are recorded in this browser session only.</div>
          </Card>
          <Card className="overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E8DED0] flex items-center justify-between"><h3 className="font-display font-bold text-[15px] text-[#302421]">Scan Log</h3><button className="text-[11px] font-bold text-[#81736D] hover:text-[#641E2B] cursor-pointer" onClick={()=>{setScanLog([]);toast("Scan log cleared");}}>Clear</button></div>
            <div className="divide-y divide-[#E8DED0]/60 max-h-[360px] overflow-y-auto">
              {scanLog.map(s=>(
                <div key={s.id} className="px-5 py-3 flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${s.ok?"bg-[#E7F3EC] text-[#256B45]":"bg-[#FBE8EA] text-[#A4232E]"}`}>{s.ok?<CheckCircle2 size={15}/>:<AlertTriangle size={15}/>}</div>
                  <div className="flex-1 min-w-0"><div className="mono text-[12px] font-bold text-[#302421]">{s.code}</div><div className="text-[10px] text-[#81736D]">{s.type} · {s.dock}</div></div>
                  <span className="text-[10px] font-semibold text-[#81736D]">{s.time}</span>
                </div>
              ))}
              {scanLog.length===0 && <div className="p-8 text-center text-[12px] text-[#81736D]">No scans recorded yet.</div>}
            </div>
          </Card>
        </div>
      )}

      {tab==="bags" && (
        <div className="grid lg:grid-cols-3 gap-5 items-start">
          <Card className="p-5">
            <h3 className="font-display font-bold text-[16px] text-[#302421] flex items-center gap-1.5"><Boxes size={16} className="text-[#641E2B]"/> Create Bag</h3>
            <div className="mt-4 space-y-3">
              <div><label className={labelCls}>Destination</label><select className={inputCls} value={newBagDest} onChange={e=>setNewBagDest(e.target.value)}><option>Dallas, TX</option><option>Phoenix, AZ</option><option>Boston, MA</option><option>Charlotte, NC</option><option>Colorado Springs, CO</option><option>Seattle, WA</option></select></div>
              <div><label className={labelCls}>Origin hub</label><input className={inputCls} value="Chicago Hub" readOnly/></div>
              <button className={btnPrimary+" w-full justify-center"} onClick={createBag}><Plus size={15}/> Create bag</button>
            </div>
            <div className="mt-4 bg-[#F8F3E9] border border-[#E8DED0] rounded-xl p-3 text-[11px] text-[#81736D]">Open bags accept scans until sealed. Sealing generates a tamper-evident seal number used on the manifest.</div>
          </Card>
          <Card className="lg:col-span-2 overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E8DED0] flex items-center justify-between"><h3 className="font-display font-bold text-[16px] text-[#302421]">Bag Management</h3><span className="text-[11px] font-bold text-[#81736D]">{bags.length} bags</span></div>
            <div className="divide-y divide-[#E8DED0]/60">
              {bags.map(b=>(
                <div key={b.id} className="px-5 py-3.5 flex flex-wrap items-center gap-3 hover:bg-[#F8F3E9]/50 transition-colors">
                  <div className="w-9 h-9 rounded-xl bg-[#F4E7E9] text-[#641E2B] flex items-center justify-center shrink-0"><Layers size={16}/></div>
                  <div className="flex-1 min-w-[150px]"><div className="mono text-[12px] font-bold text-[#302421]">{b.id}</div><div className="text-[10px] text-[#81736D]">{b.hub} → {b.destination} · {b.parcels} parcels · {b.weightKg} kg</div></div>
                  <span className={`text-[9px] font-bold px-2 py-1 rounded-full ${b.status==="Sealed"?"bg-[#E7F3EC] text-[#256B45]":b.status==="Open"?"bg-[#FBF0DD] text-[#9E5E16]":"bg-[#F4E7E9] text-[#641E2B]"}`}>{b.status.toUpperCase()}</span>
                  <div className="text-[10px] mono text-[#81736D] hidden sm:block">{b.seal}</div>
                  {b.status==="Open"?<button className="px-3 py-1.5 rounded-lg bg-[#49131F] hover:bg-[#641E2B] text-[#F8F3E9] text-[11px] font-semibold cursor-pointer" onClick={()=>sealBag(b.id)}><Lock size={11} className="inline mb-0.5"/> Seal bag</button>:<button className="px-3 py-1.5 rounded-lg bg-[#F3ECE0] text-[#302421] hover:bg-[#EAE0CE] text-[11px] font-bold cursor-pointer" onClick={()=>toast(`${b.parcels} parcels in ${b.id} listed`)}>View parcels</button>}
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {tab==="manifests" && (
        <div className="space-y-4">
          <Card className="p-5 flex flex-wrap items-center justify-between gap-3">
            <div><h3 className="font-display font-bold text-[16px] text-[#302421] flex items-center gap-1.5"><FileText size={16} className="text-[#641E2B]"/> Manifest Creation</h3><p className="text-[12px] text-[#81736D] mt-0.5">Build, seal and depart linehaul manifests.</p></div>
            <button className={btnPrimary} onClick={createManifest}><Plus size={15}/> Create manifest</button>
          </Card>
          <Card className="overflow-hidden">
            <div className="overflow-x-auto"><table className="w-full text-[12px] min-w-[720px]"><thead><tr className="text-left text-[10px] uppercase tracking-wider text-[#81736D] bg-[#F8F3E9]/85 border-b border-[#E8DED0]"><th className="px-5 py-2.5 font-bold">Manifest</th><th className="px-3 py-2.5 font-bold">Lane</th><th className="px-3 py-2.5 font-bold">Parcels</th><th className="px-3 py-2.5 font-bold">Weight</th><th className="px-3 py-2.5 font-bold">Vehicle</th><th className="px-3 py-2.5 font-bold">Seal</th><th className="px-3 py-2.5 font-bold">Status</th><th className="px-3 py-2.5"/></tr></thead>
              <tbody>{manifests.map(m=>(
                <tr key={m.id} className="border-t border-[#E8DED0]/60 hover:bg-[#F8F3E9]/60">
                  <td className="px-5 py-3"><div className="mono font-bold text-[#641E2B]">{m.id}</div><div className="text-[10px] text-[#81736D]">{m.createdAt}</div></td>
                  <td className="px-3 py-3 text-[#302421]">{m.origin} → {m.destination}</td>
                  <td className="px-3 py-3 font-bold text-[#302421]">{m.parcels}</td>
                  <td className="px-3 py-3 text-[#302421]">{m.weightKg.toLocaleString()} kg</td>
                  <td className="px-3 py-3 text-[#81736D]">{m.vehicle}</td>
                  <td className="px-3 py-3 mono text-[#81736D]">{m.seal}</td>
                  <td className="px-3 py-3"><span className={`text-[9px] font-bold px-2 py-1 rounded-full ${m.status==="Departed"?"bg-[#E7F3EC] text-[#256B45]":m.status==="Locked"?"bg-[#F4E7E9] text-[#641E2B]":"bg-[#FBF0DD] text-[#9E5E16]"}`}>{m.status.toUpperCase()}</span></td>
                  <td className="px-3 py-3">{m.status==="Draft"?<button className="text-[10px] font-bold text-[#641E2B] hover:underline cursor-pointer" onClick={()=>lockManifest(m.id)}>Lock & seal</button>:m.status==="Locked"?<button className="text-[10px] font-bold text-[#256B45] hover:underline cursor-pointer" onClick={()=>{setManifests(manifests.map(x=>x.id===m.id?{...x,status:"Departed"}:x));toast(`Manifest ${m.id} departed — linehaul notified`);}}><Truck size={11} className="inline mb-0.5"/> Depart</button>:<span className="text-[10px] font-semibold text-[#81736D]">Completed</span>}</td>
                </tr>
              ))}</tbody></table></div>
          </Card>
        </div>
      )}

      {tab==="alerts" && (
        <div className="space-y-3">
          {alerts.map(a=>(
            <Card key={a.id} className="p-4 flex flex-wrap items-center gap-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${a.severity==="High"?"bg-[#FBE8EA] text-[#A4232E]":a.severity==="Medium"?"bg-[#FBF0DD] text-[#9E5E16]":"bg-[#F3ECE0] text-[#81736D]"}`}><ShieldAlert size={18}/></div>
              <div className="flex-1 min-w-[200px]">
                <div className="flex items-center gap-2 flex-wrap"><span className="mono text-[12px] font-bold text-[#641E2B]">{a.parcel}</span><span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${a.severity==="High"?"bg-[#FBE8EA] text-[#A4232E]":a.severity==="Medium"?"bg-[#FBF0DD] text-[#9E5E16]":"bg-[#F3ECE0] text-[#81736D]"}`}>{a.severity.toUpperCase()}</span><span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${a.status==="Open"?"bg-[#FBE8EA] text-[#A4232E]":"bg-[#E7F3EC] text-[#256B45]"}`}>{a.status.toUpperCase()}</span></div>
                <div className="text-[12px] text-[#302421] mt-1">{a.note}</div>
                <div className="text-[10px] text-[#81736D] font-semibold mt-0.5">Expected {a.expected} · Scanned {a.scannedAt}</div>
              </div>
              {a.status==="Open"?<div className="flex gap-2"><button className={btnGhost+" !py-2 !text-[11px]"} onClick={()=>toast("Parcel re-routed to "+a.expected+" (simulated)")}>Re-route</button><button className="px-3 py-2 rounded-xl bg-[#256B45] hover:bg-[#1E5637] text-[#FFFDF8] text-[11px] font-semibold cursor-pointer" onClick={()=>resolveAlert(a.id)}>Resolve</button></div>:<span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#256B45]"><CheckCircle2 size={14}/> Resolved</span>}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
