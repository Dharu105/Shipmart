"use client";
import { useState, useEffect } from "react";
import { MapPin, Truck, Navigation, Phone, Package, CheckCircle2, Search, Share2, Bell, Building2, ClipboardCheck, PackageCheck, Send, Warehouse, Flag, Copy, Printer, AlertTriangle, FlaskConical } from "lucide-react";
import { Card, Badge, PageHead, btnPrimary, btnGhost } from "./ui";
import { statusColor, cityPos, journeyFor, detailFor, journeyStageIndex, type Shipment } from "@/lib/data";
import { printLabel } from "./shipping-label";

const STAGE_ICONS = [ClipboardCheck, PackageCheck, Warehouse, Send, Building2, Truck, Flag];

export function TrackingView({shipments,toast,initialTracking}:{shipments:Shipment[];toast:(m:string)=>void;initialTracking?:string}){
  const active = shipments.filter(s=>s.status==="In Transit"||s.status==="Out for Delivery");
  const [query,setQuery]=useState(initialTracking||"");
  const [sel,setSel]=useState<Shipment|null>(null);
  const [error,setError]=useState("");
  const [tick,setTick]=useState(0);
  useEffect(()=>{ const t=setInterval(()=>setTick(v=>v+1),3000); return ()=>clearInterval(t); },[]);
  useEffect(()=>{ if(initialTracking){ const f=shipments.find(s=>s.tracking.toLowerCase()===initialTracking.toLowerCase()); if(f){ setSel(f); setQuery(initialTracking); setError(""); } } },[initialTracking,shipments]);

  const track=(id:string)=>{
    const q=id.trim().toLowerCase();
    if(!q){ setError("Please enter a tracking ID."); return; }
    const f=shipments.find(s=>s.tracking.toLowerCase()===q);
    if(f){ setSel(f); setError(""); toast("Tracking loaded for "+f.tracking); }
    else { setSel(null); setError("No shipment found for “"+id.trim()+"”. Try one of the sample IDs below."); }
  };

  const from = sel ? (cityPos[sel.origin]||{x:50,y:50}) : {x:50,y:50};
  const to = sel ? (cityPos[sel.destination]||{x:70,y:30}) : {x:70,y:30};
  const truckX = sel ? from.x + (to.x-from.x)*(sel.progress/100) + Math.sin(tick)*0.6 : 50;
  const truckY = sel ? from.y + (to.y-from.y)*(sel.progress/100) + Math.cos(tick)*0.6 : 50;
  const midX=(from.x+to.x)/2, midY=(from.y+to.y)/2-8;
  const journey = sel ? journeyFor(sel) : [];
  const curIdx = sel ? journeyStageIndex(sel) : 0;
  const detail = sel ? detailFor(sel) : null;

  return (
    <div className="anim-in">
      <PageHead title="Live Tracking" sub="Enter a tracking ID to view the full shipment journey" actions={<span className="inline-flex items-center gap-2 text-[12px] font-bold text-[#256B45] bg-[#E7F3EC] border border-[#256B45]/20 px-3 py-2 rounded-xl"><span className="w-2 h-2 rounded-full bg-[#256B45] pulse-dot"/> {active.length} vehicles live</span>}/>

      {/* Tracking ID entry */}
      <Card className="p-5 mb-5 border-2 !border-[#641E2B]/25">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[240px]">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#81736D]"/>
            <input value={query} onChange={e=>setQuery(e.target.value)} onKeyDown={e=>e.key==="Enter"&&track(query)} placeholder="Enter tracking ID — e.g. SS360-88421" className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#F8F3E9] border border-[#E8DED0] focus:bg-[#FFFFFF] focus:border-[#641E2B] focus:ring-2 focus:ring-[#641E2B]/15 text-[14px] font-semibold text-[#302421] placeholder:text-[#81736D]/75 mono transition-all"/>
          </div>
          <button className={btnPrimary+" !px-6 !py-3"} onClick={()=>track(query)}><Navigation size={15}/> Track</button>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold bg-[#FBF0DD] text-[#9E5E16] border border-[#9E5E16]/20 px-3 py-2 rounded-xl"><FlaskConical size={13}/> SIMULATED TRACKING DATA</span>
        </div>
        {error && <div className="mt-3 bg-[#FBE8EA] border border-[#A4232E]/25 text-[#A4232E] text-[12px] font-semibold rounded-xl px-4 py-3 flex gap-2"><AlertTriangle size={15} className="shrink-0 mt-0.5"/>{error}</div>}
        <div className="mt-3.5 flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold text-[#81736D] uppercase tracking-wider">Try a sample:</span>
          {shipments.slice(0,6).map(s=>(
            <button key={s.id} onClick={()=>{setQuery(s.tracking);track(s.tracking);}} className={`mono text-[11px] font-bold px-2.5 py-1.5 rounded-lg transition-all cursor-pointer ${sel?.tracking===s.tracking?"bg-[#49131F] text-[#F8F3E9] shadow-sm":"bg-[#F3ECE0] text-[#81736D] hover:bg-[#EAE0CE] hover:text-[#302421]"}`}>{s.tracking}</button>
          ))}
        </div>
      </Card>

      {!sel && (
        <Card className="p-10 text-center">
          <div className="w-16 h-16 rounded-full bg-[#F4E7E9] text-[#641E2B] flex items-center justify-center mx-auto"><Package size={28}/></div>
          <h3 className="font-display font-bold text-[19px] text-[#302421] mt-4">Track any shipment</h3>
          <p className="text-[13px] text-[#81736D] mt-1 max-w-md mx-auto">Enter a tracking ID above to see the complete journey — booking, pickup, hub scans, dispatch, out-for-delivery and delivery — on an interactive route map.</p>
          <p className="text-[11px] font-bold text-[#9E5E16] bg-[#FBF0DD] border border-[#9E5E16]/20 inline-block px-3.5 py-1.5 rounded-full mt-4">Demonstration mode — all tracking events shown are simulated sample data.</p>
        </Card>
      )}

      {sel && detail && (
        <div className="grid lg:grid-cols-3 gap-5 items-start">
          <div className="lg:col-span-2 space-y-5">
            {/* Summary */}
            <Card className="p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap"><span className="mono text-[15px] font-bold text-[#641E2B]">{sel.tracking}</span><Badge status={sel.status}/><span className="text-[11px] font-bold bg-[#F3ECE0] text-[#302421] px-2.5 py-1 rounded-full">{sel.service} Service</span></div>
                  <div className="font-display font-bold text-[18px] text-[#302421] mt-2">{sel.origin} <span className="text-[#B8757D]">→</span> {sel.destination}</div>
                  <div className="text-[12px] text-[#81736D] mt-0.5">{sel.shipper} → {sel.receiver} · Booked {detail.bookingDate} · ETA {sel.eta}</div>
                </div>
                <div className="text-right">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#81736D]">Journey progress</div>
                  <div className="font-display text-[24px] font-bold text-[#641E2B] leading-none mt-1">Stage {curIdx+1}<span className="text-[#B8757D] text-[16px]">/7</span></div>
                  <div className="text-[11px] font-bold text-[#81736D] mt-0.5">{journey[curIdx]?.stage}</div>
                </div>
              </div>
              <div className="mt-4 flex items-center gap-2"><div className="flex-1 h-2.5 bg-[#F3ECE0] rounded-full overflow-hidden"><div className="h-full rounded-full transition-all duration-700" style={{width:`${sel.progress}%`,background:statusColor(sel.status)}}/></div><span className="text-[12px] font-bold text-[#302421]">{sel.progress}%</span></div>
              <div className="flex gap-2 mt-4 flex-wrap">
                <button className={btnGhost+" !py-2"} onClick={()=>{navigator.clipboard?.writeText(sel.tracking);toast("Tracking ID copied");}}><Copy size={14}/> Copy ID</button>
                <button className={btnGhost+" !py-2"} onClick={()=>toast("Live tracking link shared with receiver")}><Share2 size={14}/> Share Link</button>
                <button className={btnGhost+" !py-2"} onClick={()=>printLabel(sel)}><Printer size={14}/> Print Label</button>
                <button className={btnGhost+" !py-2"} onClick={()=>toast("Receiver notified via SMS & email")}><Bell size={14}/> Notify Receiver</button>
              </div>
            </Card>

            {/* Route map */}
            <Card className="overflow-hidden">
              <div className="relative bg-[#F3ECE0] h-[320px] sm:h-[380px] overflow-hidden">
                <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
                  <defs><pattern id="grid" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M 8 0 L 0 0 0 8" fill="none" stroke="#E4D7C5" strokeWidth="0.3"/></pattern></defs>
                  <rect width="100" height="100" fill="url(#grid)"/>
                  <path d="M0,30 Q30,25 55,35 T100,28" stroke="#D9C8B8" strokeWidth="2.5" fill="none"/>
                  <path d="M0,70 Q35,62 60,72 T100,66" stroke="#D9C8B8" strokeWidth="2.5" fill="none"/>
                  <path d="M20,0 Q25,40 22,100" stroke="#D9C8B8" strokeWidth="2" fill="none"/>
                  <path d="M70,0 Q68,45 74,100" stroke="#D9C8B8" strokeWidth="2" fill="none"/>
                  <path d="M0,48 Q50,42 100,50" stroke="#E0D1C2" strokeWidth="1.5" fill="none"/>
                </svg>
                <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
                  <path d={`M${from.x},${from.y} Q${midX},${midY} ${to.x},${to.y}`} stroke="#CBB9A8" strokeWidth="1.2" fill="none" strokeDasharray="2 2"/>
                  <path d={`M${from.x},${from.y} Q${midX},${midY} ${to.x},${to.y}`} stroke="#641E2B" strokeWidth="1.5" fill="none" strokeDasharray={`${sel.progress} 100`} pathLength={100}/>
                </svg>
                <div className="absolute -translate-x-1/2 -translate-y-full" style={{left:`${from.x}%`,top:`${from.y}%`}}>
                  <div className="flex flex-col items-center"><div className="w-8 h-8 rounded-full bg-[#49131F] text-[#FFFDF8] flex items-center justify-center shadow-lg"><Package size={14}/></div><span className="text-[10px] font-bold bg-[#FFFDF8] border border-[#E8DED0] text-[#302421] px-2 py-0.5 rounded-full shadow mt-1 whitespace-nowrap">{sel.origin}</span></div>
                </div>
                <div className="absolute -translate-x-1/2 -translate-y-full" style={{left:`${to.x}%`,top:`${to.y}%`}}>
                  <div className="flex flex-col items-center"><div className="w-8 h-8 rounded-full bg-[#256B45] text-[#FFFDF8] flex items-center justify-center shadow-lg"><MapPin size={14}/></div><span className="text-[10px] font-bold bg-[#FFFDF8] border border-[#E8DED0] text-[#302421] px-2 py-0.5 rounded-full shadow mt-1 whitespace-nowrap">{sel.destination}</span></div>
                </div>
                <div className="absolute -translate-x-1/2 -translate-y-1/2 transition-all duration-[2500ms]" style={{left:`${truckX}%`,top:`${truckY}%`}}>
                  <div className="relative"><div className="w-10 h-10 rounded-full bg-[#641E2B] text-[#FFFDF8] flex items-center justify-center shadow-xl shadow-[#49131F]/35 border-[3px] border-[#FFFDF8]"><Truck size={17}/></div><span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-[#256B45] border-2 border-[#FFFDF8] pulse-dot"/></div>
                </div>
                <div className="absolute top-3 left-3 bg-[#FFFDF8]/95 backdrop-blur border border-[#E8DED0] rounded-xl px-3.5 py-2.5 shadow-lg">
                  <div className="mono text-[12px] font-bold text-[#641E2B]">{sel.tracking}</div>
                  <div className="text-[11px] font-semibold text-[#302421]">{sel.origin} → {sel.destination}</div>
                </div>
                <div className="absolute bottom-3 right-3 bg-[#FFFDF8]/95 backdrop-blur border border-[#E8DED0] rounded-xl px-3.5 py-2.5 shadow-lg flex items-center gap-3 text-[11px] font-bold text-[#302421]">
                  <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-[#256B45] pulse-dot"/> Simulated GPS</span>
                  <span className="text-[#E8DED0]">|</span><span>Speed 62 km/h</span><span className="text-[#E8DED0]">|</span><span>ETA {sel.eta}</span>
                </div>
                <span className="absolute bottom-3 left-3 text-[9px] font-bold bg-[#FBF0DD] text-[#9E5E16] border border-[#9E5E16]/25 px-2 py-1 rounded-md">SIMULATED MAP</span>
              </div>
              <div className="p-4 flex flex-wrap items-center gap-3 border-t border-[#E8DED0] bg-[#FFFDF8]">
                <div className="flex items-center gap-3 flex-1 min-w-[200px]">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#641E2B] to-[#49131F] text-[#F8F3E9] flex items-center justify-center text-[12px] font-bold">{sel.driver.split(" ").map(w=>w[0]).join("").slice(0,2)}</div>
                  <div><div className="font-bold text-[13px] text-[#302421]">{sel.driver}</div><div className="text-[11px] text-[#81736D]">Driver · {sel.hub} · ★ 4.9</div></div>
                </div>
                <button className={btnGhost+" !py-2"} onClick={()=>toast("Calling "+sel.driver+"…")}><Phone size={14}/> Call Driver</button>
              </div>
            </Card>

            {/* Journey timeline */}
            <Card className="p-5 sm:p-6">
              <div className="flex items-center justify-between mb-5">
                <h3 className="font-display font-bold text-[17px] text-[#302421]">Shipment Journey</h3>
                <span className="text-[10px] font-bold bg-[#FBF0DD] text-[#9E5E16] px-2.5 py-1 rounded-full">SIMULATED TIMELINE</span>
              </div>
              <div>
                {journey.map((j,i)=>{
                  const Icon=STAGE_ICONS[i];
                  return (
                    <div key={j.stage} className="flex gap-4">
                      <div className="flex flex-col items-center">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 border-2 ${j.state==="done"?"bg-[#256B45] border-[#256B45] text-[#FFFDF8]":j.state==="current"?"bg-[#641E2B] border-[#641E2B] text-[#FFFDF8] shadow-lg shadow-[#641E2B]/25":"bg-[#FFFDF8] border-[#E8DED0] text-[#81736D]/60"}`}>{j.state==="done"?<CheckCircle2 size={17}/>:<Icon size={16}/>}</div>
                        {i<journey.length-1 && <div className={`w-0.5 h-10 ${j.state==="done"?"bg-[#256B45]/50":"bg-[#E8DED0]"}`}/>}
                      </div>
                      <div className="pb-6 flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`text-[14px] font-bold ${j.state==="upcoming"?"text-[#81736D]":"text-[#302421]"}`}>{j.stage}</span>
                          {j.state==="current" && <span className="text-[9px] font-bold bg-[#641E2B] text-[#FFFDF8] px-2 py-0.5 rounded-full">CURRENT</span>}
                          {j.state==="done" && <span className="text-[9px] font-bold bg-[#E7F3EC] text-[#256B45] px-2 py-0.5 rounded-full">COMPLETED</span>}
                        </div>
                        <div className="text-[12px] text-[#81736D] mt-0.5">{j.desc}</div>
                        <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1.5 text-[11px] font-semibold text-[#81736D]">
                          <span className="flex items-center gap-1"><MapPin size={11}/>{j.location}</span>
                          <span>{j.state==="upcoming"?"Expected · ":""}{j.time}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          </div>

          {/* Side panel */}
          <div className="space-y-4">
            <Card className="p-5">
              <h3 className="font-display font-bold text-[15px] text-[#302421] mb-3">Shipment Details</h3>
              <div className="space-y-2.5 text-[12px]">
                {[
                  ["Sender",detail.senderName],["Receiver",detail.receiverName],["Booking Date",detail.bookingDate],
                  ["Pickup",detail.pickupDate+" · "+detail.pickupWindow],["Description",detail.description],
                  ["Actual Weight",detail.actualWeight+" kg"],["Volumetric Weight",detail.volumetricWeight+" kg"],
                  ["Chargeable Weight",detail.chargeableWeight+" kg"],["Dimensions",`${detail.lengthCm}×${detail.widthCm}×${detail.heightCm} cm`],
                  ["Packages",String(detail.numPackages)],["Service",sel.service],["Freight Cost","$"+sel.cost],
                ].map(([k,v])=>(
                  <div key={k} className="flex justify-between gap-3"><span className="text-[#81736D] shrink-0">{k}</span><span className="font-bold text-[#302421] text-right truncate">{v}</span></div>
                ))}
              </div>
            </Card>
            <Card className="p-5">
              <h3 className="font-display font-bold text-[15px] text-[#302421] mb-3">Addresses</h3>
              <div className="space-y-3 text-[12px]">
                <div className="bg-[#F8F3E9] border border-[#E8DED0]/80 rounded-xl p-3"><div className="text-[9px] font-bold uppercase tracking-widest text-[#81736D]">Pickup</div><div className="font-bold text-[#302421] mt-1">{detail.senderAddress}</div><div className="text-[#81736D]">{detail.senderCity} · PIN {detail.senderPin}</div></div>
                <div className="bg-[#F6ECEE]/60 border border-[#B8757D]/30 rounded-xl p-3"><div className="text-[9px] font-bold uppercase tracking-widest text-[#641E2B]">Delivery</div><div className="font-bold text-[#302421] mt-1">{detail.receiverAddress}</div><div className="text-[#81736D]">{detail.receiverCity} · PIN {detail.receiverPin}</div></div>
              </div>
            </Card>
            <Card className="overflow-hidden">
              <div className="p-4 border-b border-[#E8DED0]"><h3 className="font-display font-bold text-[15px] text-[#302421]">Other Shipments</h3></div>
              <div className="max-h-[380px] overflow-y-auto divide-y divide-[#E8DED0]/60">
                {shipments.slice(0,8).map(s=>(
                  <button key={s.id} onClick={()=>{setQuery(s.tracking);track(s.tracking);}} className={`w-full text-left p-3.5 hover:bg-[#F8F3E9] transition-colors cursor-pointer ${sel.tracking===s.tracking?"bg-[#F6ECEE]/70 border-l-4 border-[#641E2B]":"border-l-4 border-transparent"}`}>
                    <div className="flex items-center justify-between gap-2"><span className="mono text-[11px] font-bold text-[#641E2B]">{s.tracking}</span><Badge status={s.status}/></div>
                    <div className="text-[11px] font-bold text-[#302421] mt-1 truncate">{s.origin} → {s.destination}</div>
                  </button>
                ))}
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
