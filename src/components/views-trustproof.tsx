"use client";
import { useState } from "react";
import { ShieldCheck, Search, Copy, Download, Share2, Lock, CheckCircle2, Circle, MapPin, Camera, PenLine, Fingerprint, QrCode, Clock, FlaskConical, BadgeCheck, FileText, ScanLine } from "lucide-react";
import { Card, Badge, PageHead, btnPrimary, btnGhost } from "./ui";
import type { Shipment } from "@/lib/data";
import { trustTrail } from "@/lib/intel";

export function TrustProof({shipments,toast,initialTracking}:{shipments:Shipment[];toast:(m:string)=>void;initialTracking?:string}){
  const [query,setQuery]=useState("");
  const first = shipments.find(s=>s.tracking===initialTracking) ?? shipments.find(s=>s.status==="Delivered") ?? shipments[0];
  const [selId,setSelId]=useState<string>(first?.id ?? "");
  const sel = shipments.find(s=>s.id===selId) ?? first;
  if(!sel){
    return (
      <div className="space-y-6 anim-in">
        <PageHead title="TrustProof Passport" subtitle="Tamper-evident digital chain of custody & proof of delivery"/>
        <Card className="p-10 text-center">
          <div className="w-12 h-12 rounded-2xl bg-[#F4E7E9] text-[#641E2B] flex items-center justify-center mx-auto mb-3"><ShieldCheck size={22}/></div>
          <h3 className="font-display text-[16px] font-bold text-[#302421]">No shipments yet</h3>
          <p className="text-[13px] text-[#81736D] mt-1 max-w-md mx-auto">Book or import a shipment to view its TrustProof digital passport and chain of custody.</p>
        </Card>
      </div>
    );
  }
  const trail = trustTrail(sel);
  const list = shipments.filter(s=>!query||s.tracking.toLowerCase().includes(query.toLowerCase())||s.receiver.toLowerCase().includes(query.toLowerCase()));

  const download=()=>{
    const lines=[
      "SHIPSMART 360 — TRUSTPROOF DIGITAL SHIPMENT PASSPORT (SIMULATED)",
      "==============================================================",
      `Passport ID: ${trail.passportId}`,
      `Tracking ID: ${sel.tracking}`,
      `Route: ${sel.origin} -> ${sel.destination}`,
      `Service: ${sel.service} | Status: ${sel.status}`,
      `Integrity: ${trail.integrity}% (${trail.events.filter(e=>e.verified).length}/${trail.events.length} events verified)`,
      "",
      "CHAIN OF CUSTODY",
      ...trail.events.map((e,i)=>`${i+1}. ${e.stage} | ${e.date} ${e.time} | ${e.location} | ${e.operator} | ${e.hash} | ${e.verified?"VERIFIED":"PENDING"}`),
      "",
      "ELECTRONIC PROOF OF DELIVERY",
      `Recipient: ${trail.pod.recipient} (${trail.pod.relationship})`,
      `Delivered: ${trail.pod.timestamp}`,
      `Signature: ${trail.pod.signature}`,
      `Photo: ${trail.pod.photoCaptured?"Captured":"Not captured"} (placeholder)`,
      `GPS: ${trail.pod.gps}`,
      `Verification: ${trail.pod.verification}`,
      `Device: ${trail.pod.device}`,
      "",
      "This document is generated from simulated demonstration data.",
    ].join("\n");
    const blob=new Blob([lines],{type:"text/plain"});
    const url=URL.createObjectURL(blob);
    const a=document.createElement("a"); a.href=url; a.download=`TrustProof-${sel.tracking}.txt`; a.click(); URL.revokeObjectURL(url);
    toast("TrustProof certificate downloaded for "+sel.tracking);
  };

  return (
    <div className="anim-in">
      <PageHead title="TrustProof — Digital Shipment Passport" sub="Immutable chain of custody, electronic proof of delivery & verification status" actions={<>
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold bg-[#FBF0DD] text-[#9E5E16] border border-[#9E5E16]/20 px-3 py-2 rounded-xl"><FlaskConical size={13}/> SIMULATED LEDGER</span>
        <button className={btnGhost} onClick={()=>toast("Passport hash verified on simulated ledger — all events intact")}><ShieldCheck size={15}/> Verify passport</button>
      </>}/>

      <div className="grid lg:grid-cols-3 gap-5 items-start">
        {/* Passport selector */}
        <Card className="overflow-hidden order-2 lg:order-1">
          <div className="p-4 border-b border-[#E8DED0] bg-[#F8F3E9]/60">
            <h3 className="font-display font-bold text-[15px] text-[#302421] mb-2.5 flex items-center gap-1.5"><FileText size={14} className="text-[#641E2B]"/> Shipment passports</h3>
            <div className="relative"><Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#81736D]"/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search tracking or receiver…" className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#FFFDF8] border border-[#E8DED0] text-[12px] font-medium text-[#302421] placeholder:text-[#81736D]/75 focus:border-[#641E2B] focus:ring-2 focus:ring-[#641E2B]/15 transition"/></div>
          </div>
          <div className="max-h-[560px] overflow-y-auto divide-y divide-[#E8DED0]/60">
            {list.map(s=>{
              const t=trustTrail(s);
              return (
                <button key={s.id} onClick={()=>setSelId(s.id)} className={`w-full text-left p-3.5 hover:bg-[#F8F3E9] transition-colors border-l-4 cursor-pointer ${sel.id===s.id?"bg-[#F6ECEE]/70 border-[#641E2B]":"border-transparent"}`}>
                  <div className="flex items-center justify-between gap-2"><span className="mono text-[11px] font-bold text-[#641E2B]">{s.tracking}</span><Badge status={s.status}/></div>
                  <div className="text-[11px] font-bold text-[#302421] mt-1 truncate">{s.receiver}</div>
                  <div className="flex items-center justify-between mt-1"><span className="text-[10px] text-[#81736D] truncate">{s.destination}</span><span className="text-[9px] font-bold" style={{color:t.integrity>=85?"#256B45":t.integrity>=57?"#A46214":"#A4232E"}}>{t.integrity}% verified</span></div>
                </button>
              );
            })}
            {list.length===0 && <div className="p-8 text-center text-[12px] text-[#81736D]">No shipments found.</div>}
          </div>
        </Card>

        {/* Passport */}
        <div className="lg:col-span-2 space-y-5 order-1 lg:order-2">
          <Card className="overflow-hidden">
            <div className="bg-gradient-to-br from-[#49131F] via-[#591725] to-[#641E2B] p-6 text-[#F8F3E9]">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2"><ShieldCheck size={16} className="text-[#9CD6B5]"/><span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#E6C5C9]">Digital Shipment Passport</span></div>
                  <div className="mono text-[19px] font-bold mt-2 tracking-wide text-[#FFFDF8]">{trail.passportId}</div>
                  <div className="text-[12px] text-[#F8F3E9]/85 mt-0.5">{sel.shipper} → {sel.receiver} · {sel.origin} → {sel.destination}</div>
                  <div className="flex flex-wrap gap-1.5 mt-2.5">
                    <span className="text-[9px] font-bold bg-[#360C15]/55 border border-[#B8757D]/30 px-2.5 py-0.5 rounded-full">{sel.service.toUpperCase()}</span>
                    <span className="text-[9px] font-bold bg-[#360C15]/55 border border-[#B8757D]/30 px-2.5 py-0.5 rounded-full">{sel.weight}</span>
                    <span className="text-[9px] font-bold bg-[#360C15]/55 border border-[#B8757D]/30 px-2.5 py-0.5 rounded-full">{sel.tracking}</span>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[9px] font-bold uppercase tracking-wider text-[#E6C5C9]">Verification</div>
                  <div className={`text-[13px] font-bold flex items-center justify-end gap-1.5 mt-1 ${trail.pod.verification==="Verified"?"text-[#9CD6B5]":trail.pod.verification==="Partial"?"text-[#E6B89C]":"text-[#E6D6D0]"}`}>{trail.pod.verification==="Verified"?<BadgeCheck size={15}/>:<Clock size={15}/>}{trail.pod.verification.toUpperCase()}</div>
                  <div className="mt-2.5 text-[9px] font-bold uppercase text-[#E6C5C9]">Integrity {trail.integrity}%</div>
                  <div className="w-28 h-1.5 bg-[#360C15]/60 rounded-full mt-1 overflow-hidden ml-auto"><div className="h-full rounded-full bg-[#9CD6B5]" style={{width:`${trail.integrity}%`}}/></div>
                </div>
              </div>
            </div>
            <div className="p-4 flex flex-wrap items-center gap-2 border-b border-[#E8DED0] bg-[#F8F3E9]/45">
              <button className={btnPrimary+" !py-2 !text-[12px]"} onClick={()=>toast("Passport verification complete — chain intact")}><ShieldCheck size={14}/> Verify chain</button>
              <button className={btnGhost+" !py-2 !text-[12px]"} onClick={()=>{navigator.clipboard?.writeText(trail.passportId);toast("Passport ID copied to clipboard");}}><Copy size={14}/> Copy ID</button>
              <button className={btnGhost+" !py-2 !text-[12px]"} onClick={download}><Download size={14}/> Download certificate</button>
              <button className={btnGhost+" !py-2 !text-[12px]"} onClick={()=>toast("Passport link shared with shipper, receiver & insurer")}><Share2 size={14}/> Share</button>
              <span className="ml-auto inline-flex items-center gap-1.5 text-[10px] font-bold text-[#9E5E16] bg-[#FBF0DD] border border-[#9E5E16]/25 px-2.5 py-1.5 rounded-lg"><FlaskConical size={11}/> SAMPLE DATA</span>
            </div>

            {/* Chain of custody */}
            <div className="p-5 sm:p-6">
              <div className="flex items-center justify-between mb-4"><h3 className="font-display font-bold text-[17px] text-[#302421]">Chain of Custody</h3><span className="text-[10px] font-bold text-[#81736D]">{trail.events.filter(e=>e.verified).length} / {trail.events.length} events verified</span></div>
              <div>
                {trail.events.map((e,i)=>(
                  <div key={e.stage} className="flex gap-3.5">
                    <div className="flex flex-col items-center">
                      <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 border-2 ${e.verified?"bg-[#256B45] border-[#256B45] text-[#FFFDF8]":"bg-[#FFFDF8] border-[#E8DED0] text-[#81736D]/50"}`}>{e.verified?<CheckCircle2 size={16}/>:<Circle size={15}/>}</div>
                      {i<trail.events.length-1 && <div className={`w-0.5 h-11 ${e.verified?"bg-[#256B45]/45":"bg-[#E8DED0]"}`}/>}
                    </div>
                    <div className="pb-5 flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`text-[13px] font-bold ${e.verified?"text-[#302421]":"text-[#81736D]"}`}>{e.stage}</span>
                        {e.verified?<span className="text-[8px] font-bold bg-[#E7F3EC] text-[#256B45] px-1.5 py-0.5 rounded-full">VERIFIED</span>:<span className="text-[8px] font-bold bg-[#F3ECE0] text-[#81736D] px-1.5 py-0.5 rounded-full">PENDING</span>}
                      </div>
                      <div className="text-[11px] text-[#81736D] mt-0.5">{e.detail}</div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-[10px] font-semibold text-[#81736D]">
                        <span className="flex items-center gap-1"><MapPin size={10}/>{e.location}</span>
                        <span>{e.date} · {e.time}</span>
                        <span>{e.operator}</span>
                      </div>
                      <div className="mono text-[9px] text-[#81736D]/80 mt-1 flex items-center gap-1"><Lock size={9}/>{e.hash}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </Card>

          {/* POD */}
          <Card className="p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <h3 className="font-display font-bold text-[17px] text-[#302421] flex items-center gap-1.5"><ShieldCheck size={16} className="text-[#256B45]"/> Electronic Proof of Delivery</h3>
              <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${trail.pod.verification==="Verified"?"bg-[#E7F3EC] text-[#256B45]":"bg-[#FBF0DD] text-[#9E5E16]"}`}>{trail.pod.verification.toUpperCase()}</span>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-2.5 text-[12px]">
                {[["Recipient name",trail.pod.recipient],["Relationship",trail.pod.relationship],["Delivery timestamp",trail.pod.timestamp],["GPS location",trail.pod.gps],["OTP verification",trail.pod.otp],["Capture device",trail.pod.device]].map(([k,v])=>(
                  <div key={k} className="flex justify-between gap-3 border-b border-dashed border-[#E8DED0] pb-2"><span className="text-[#81736D] shrink-0">{k}</span><span className="font-bold text-[#302421] text-right">{v}</span></div>
                ))}
                <div className="flex justify-between gap-3"><span className="text-[#81736D]">Photo evidence</span><span className={`font-bold ${trail.pod.photoCaptured?"text-[#256B45]":"text-[#A46214]"}`}>{trail.pod.photoCaptured?"Captured":"Pending"}</span></div>
              </div>
              <div className="space-y-3">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-widest text-[#81736D] mb-1.5 flex items-center gap-1"><PenLine size={11}/> Signature</div>
                  <div className="h-[74px] border-2 border-dashed border-[#E8DED0] rounded-xl bg-[#F8F3E9] flex items-center justify-center relative">
                    {trail.delivered ? <span className="font-[cursive] text-[22px] text-[#49131F]">{trail.pod.signature}</span> : <span className="text-[11px] font-semibold text-[#81736D]">Signature placeholder — awaiting delivery</span>}
                    <span className="absolute bottom-1.5 right-2 text-[8px] font-bold text-[#B8757D]">e-sign placeholder</span>
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-widest text-[#81736D] mb-1.5 flex items-center gap-1"><Camera size={11}/> Delivery photograph</div>
                  <div className="h-[74px] rounded-xl border border-[#E8DED0] overflow-hidden relative bg-gradient-to-br from-[#F3ECE0] via-[#F8F3E9] to-[#F6ECEE] flex items-center justify-center">
                    {trail.pod.photoCaptured ? <div className="flex flex-col items-center text-[#81736D]"><Camera size={20}/><span className="text-[9px] font-bold mt-1">Parcel at door · photo placeholder</span></div> : <span className="text-[10px] text-[#81736D] font-semibold">Photo placeholder</span>}
                    <span className="absolute top-1.5 left-1.5 text-[8px] font-bold bg-[#FFFDF8]/90 text-[#49131F] px-1.5 py-0.5 rounded">SIMULATED</span>
                  </div>
                </div>
                <div className="flex items-center gap-3 bg-[#F8F3E9] border border-[#E8DED0]/80 rounded-xl p-2.5">
                  <div className="w-12 h-12 rounded-lg bg-[#FFFDF8] border border-[#E8DED0] grid grid-cols-4 grid-rows-4 gap-[1.5px] p-1 shrink-0">
                    {Array.from({length:16}).map((_,i)=><div key={i} className={`rounded-[1px] ${[0,1,2,4,5,7,8,10,11,13,14,15].includes(i)?"bg-[#49131F]":"bg-[#F3ECE0]"}`}/>)}
                  </div>
                  <div className="min-w-0"><div className="text-[10px] font-bold text-[#302421] flex items-center gap-1"><QrCode size={11}/> Passport QR</div><div className="mono text-[9px] text-[#81736D] truncate">{trail.passportId}</div><div className="text-[9px] text-[#81736D]">Scan to verify at hub</div></div>
                </div>
              </div>
            </div>
            <div className="mt-4 grid sm:grid-cols-3 gap-2 text-center">
              {[{l:"Booking proof",v:trail.events[0].verified},{l:"Pickup proof",v:trail.events[1].verified},{l:"Delivery proof",v:trail.events[6].verified}].map(x=>(
                <div key={x.l} className={`rounded-xl p-2.5 text-[10px] font-bold ${x.v?"bg-[#E7F3EC] text-[#256B45]":"bg-[#F8F3E9] text-[#81736D]"}`}>{x.v?<CheckCircle2 size={12} className="inline mb-0.5"/>:<Clock size={12} className="inline mb-0.5"/>} {x.l}</div>
              ))}
            </div>
          </Card>

          <Card className="p-4 flex flex-wrap items-center gap-2 text-[11px] text-[#81736D]">
            <Fingerprint size={14} className="text-[#641E2B]"/><span><b className="text-[#302421]">Tamper-evident:</b> each event carries a hash chained to the previous one. Prototype hashes are generated deterministically and stored in the browser only — shown for demonstration.</span>
            <button className="ml-auto text-[11px] font-bold text-[#641E2B] hover:text-[#49131F] inline-flex items-center gap-1 cursor-pointer" onClick={()=>toast("Scan event log exported (simulated)")}><ScanLine size={12}/> Export scan log</button>
          </Card>
        </div>
      </div>
    </div>
  );
}
