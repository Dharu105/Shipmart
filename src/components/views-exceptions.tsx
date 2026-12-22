"use client";
import { useMemo, useState } from "react";
import { AlertTriangle, PackageX, Clock, MapPinOff, UserX, PackageMinus, RotateCcw, Search, CheckCircle2, Download, Calendar, MapPin, FlaskConical, Phone, ShieldCheck, FileWarning } from "lucide-react";
import { Card, PageHead, btnPrimary, btnGhost, inputCls } from "./ui";
import { exceptionRecords, type ExceptionRecord, type ExceptionCategory } from "@/lib/intel";

const CATEGORIES: {key:ExceptionCategory|"All";label:string;icon:any;color:string}[] = [
  { key:"All", label:"All Cases", icon:FileWarning, color:"#641E2B" },
  { key:"Failed Delivery", label:"Failed Deliveries", icon:PackageX, color:"#A4232E" },
  { key:"Delayed Shipment", label:"Delayed Shipments", icon:Clock, color:"#A46214" },
  { key:"Incorrect Address", label:"Incorrect Addresses", icon:MapPinOff, color:"#7B2838" },
  { key:"Recipient Unavailable", label:"Recipient Unavailable", icon:UserX, color:"#8C4A58" },
  { key:"Damaged Shipment", label:"Damaged Shipments", icon:PackageMinus, color:"#9C4A28" },
  { key:"Return to Origin", label:"Return to Origin", icon:RotateCcw, color:"#49131F" },
];

const sevColor=(s:string)=> s==="High"?"#A4232E":s==="Medium"?"#A46214":"#256B45";

export function ExceptionsView({toast}:{toast:(m:string)=>void}){
  const [items,setItems]=useState<ExceptionRecord[]>(exceptionRecords);
  const [cat,setCat]=useState<ExceptionCategory|"All">("All");
  const [status,setStatus]=useState("All");
  const [q,setQ]=useState("");

  const counts = useMemo(()=>{
    const c:Record<string,number>={};
    CATEGORIES.forEach(k=>{ c[k.key]= k.key==="All"? items.length : items.filter(i=>i.category===k.key).length; });
    return c;
  },[items]);

  const filtered = items.filter(i=>(cat==="All"||i.category===cat)&&(status==="All"||i.status===status)&&(!q||i.tracking.toLowerCase().includes(q.toLowerCase())||i.customer.toLowerCase().includes(q.toLowerCase())||i.destination.toLowerCase().includes(q.toLowerCase())));

  const resolve=(id:number,resolution:string)=>{ setItems(items.map(i=>i.id===id?{...i,status:"Resolved",sla:"Met"}:i)); toast(resolution); };
  const open = items.filter(i=>i.status!=="Resolved").length;
  const high = items.filter(i=>i.severity==="High"&&i.status!=="Resolved").length;

  const exportCsv=()=>{
    const header="Tracking,Category,Severity,Customer,Destination,Status,Raised,Resolution\n";
    const body=filtered.map(i=>[i.tracking,i.category,i.severity,i.customer,i.destination,i.status,i.raisedAt,i.resolution].join(",")).join("\n");
    const blob=new Blob([header+body],{type:"text/csv"}); const url=URL.createObjectURL(blob);
    const a=document.createElement("a"); a.href=url; a.download="exceptions.csv"; a.click(); URL.revokeObjectURL(url);
    toast("Exception register exported ("+filtered.length+" cases)");
  };

  return (
    <div className="anim-in">
      <PageHead title="Exceptions & Returns" sub="Failed deliveries, delays, address issues, unavailable recipients, damage & RTO" actions={<>
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold bg-[#FBF0DD] text-[#9E5E16] border border-[#9E5E16]/20 px-3 py-2 rounded-xl"><FlaskConical size={13}/> SAMPLE CASES</span>
        <button className={btnGhost} onClick={exportCsv}><Download size={15}/> Export</button>
        <button className={btnPrimary} onClick={()=>toast("Exception raised — dispatch team notified")}><AlertTriangle size={15}/> Report Exception</button>
      </>}/>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 mb-5">
        {[{l:"Open Cases",v:open,c:"#A4232E"},{l:"High Severity",v:high,c:"#9C4A28"},{l:"Resolved (7d)",v:items.filter(i=>i.status==="Resolved").length+14,c:"#256B45"},{l:"Return Rate",v:"1.9%",c:"#641E2B"}].map(k=>(
          <Card key={k.l} className="p-4"><div className="text-[11px] font-bold text-[#81736D] uppercase tracking-wider">{k.l}</div><div className="font-display text-[24px] font-bold mt-1" style={{color:k.c}}>{k.v}</div></Card>
        ))}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-7 gap-2.5 mb-5">
        {CATEGORIES.map(k=>{const I=k.icon; return (
          <button key={k.key} onClick={()=>setCat(k.key)} className={`text-left p-3 rounded-2xl border transition-all cursor-pointer ${cat===k.key?"border-[#641E2B] bg-[#F6ECEE]/75 shadow-sm":"border-[#E8DED0] bg-[#FFFDF8] hover:border-[#B8757D]/60"}`}>
            <div className="flex items-center justify-between"><I size={16} style={{color:k.color}}/><span className="font-display text-[16px] font-bold" style={{color:k.color}}>{counts[k.key]}</span></div>
            <div className="text-[10px] font-bold text-[#302421] mt-1.5 leading-tight">{k.label}</div>
          </button>
        );})}
      </div>

      <Card className="p-3.5 mb-4 flex flex-wrap gap-2 items-center">
        <div className="relative flex-1 min-w-[200px] max-w-sm"><Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#81736D]"/><input value={q} onChange={e=>setQ(e.target.value)} placeholder="Search tracking, customer, destination…" className={inputCls+" pl-10"}/></div>
        <div className="flex gap-1.5">{["All","Open","In Review","Resolved"].map(s=><button key={s} onClick={()=>setStatus(s)} className={`px-3 py-1.5 rounded-full text-[11px] font-bold transition-all cursor-pointer ${status===s?"bg-[#49131F] text-[#F8F3E9] shadow-sm":"bg-[#F3ECE0] text-[#81736D] hover:text-[#302421]"}`}>{s}</button>)}</div>
        <span className="ml-auto text-[11px] font-bold text-[#81736D]">{filtered.length} cases</span>
      </Card>

      <div className="space-y-3">
        {filtered.map(x=>(
          <Card key={x.id} className="p-4 flex flex-wrap items-center gap-3 hover:border-[#B8757D]/60 transition-all">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{background:sevColor(x.severity)+"18",color:sevColor(x.severity)}}><AlertTriangle size={18}/></div>
            <div className="flex-1 min-w-[230px]">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-bold text-[13px] text-[#302421]">{x.category}</span>
                <span className="text-[9px] font-bold px-2 py-0.5 rounded-full" style={{background:sevColor(x.severity)+"18",color:sevColor(x.severity)}}>{x.severity.toUpperCase()}</span>
                <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${x.status==="Resolved"?"bg-[#E7F3EC] text-[#256B45]":x.status==="In Review"?"bg-[#FBF0DD] text-[#9E5E16]":"bg-[#FBE8EA] text-[#A4232E]"}`}>{x.status.toUpperCase()}</span>
                <span className={`text-[9px] font-bold ${x.sla==="Met"?"text-[#81736D]":"text-[#A4232E]"}`}>{x.sla}</span>
              </div>
              <div className="text-[11px] text-[#81736D] mt-1">{x.desc}</div>
              <div className="text-[10px] text-[#81736D] font-semibold mt-1 flex flex-wrap items-center gap-3">
                <span className="mono text-[#641E2B] font-bold">{x.tracking}</span>
                <span className="flex items-center gap-1"><MapPin size={10}/>{x.destination}</span>
                <span>{x.customer}</span>
                <span className="flex items-center gap-1"><Calendar size={10}/>{x.raisedAt}</span>
              </div>
              <div className="text-[10px] text-[#81736D] mt-1"><b className="text-[#302421]">Playbook:</b> {x.resolution}</div>
            </div>
            {x.status!=="Resolved" ? (
              <div className="flex gap-2 flex-wrap">
                <button className={btnGhost+" !py-2 !text-[11px]"} onClick={()=>toast("Contacting "+x.customer+" (simulated call)")}><Phone size={12}/> Contact</button>
                <button className={btnGhost+" !py-2 !text-[11px]"} onClick={()=>{setItems(items.map(i=>i.id===x.id?{...i,status:"In Review"}:i));toast(x.tracking+" moved to In Review");}}><ShieldCheck size={12}/> Review</button>
                <button className="px-3 py-2 rounded-xl bg-[#256B45] hover:bg-[#1E5637] text-[#FFFDF8] text-[11px] font-semibold cursor-pointer" onClick={()=>resolve(x.id,`${x.tracking} resolved · ${x.resolution}`)}>Resolve</button>
              </div>
            ) : <span className="inline-flex items-center gap-1.5 text-[#256B45] font-bold text-[11px]"><CheckCircle2 size={14}/> Resolved</span>}
          </Card>
        ))}
        {filtered.length===0 && <Card className="p-10 text-center"><p className="text-[13px] text-[#81736D] font-medium">No exception cases match your filters.</p><button className="mt-3 text-[12px] font-bold text-[#641E2B] underline cursor-pointer" onClick={()=>{setCat("All");setStatus("All");setQ("");}}>Clear filters</button></Card>}
      </div>
    </div>
  );
}
