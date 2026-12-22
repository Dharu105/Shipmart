"use client";
import { useState } from "react";
import { User, Phone, Mail, MapPin, Navigation, CheckCircle2, Truck, Clock, Camera, PenLine, X, AlertTriangle, Star, Boxes, BatteryFull, Signal, ChevronRight, PackageCheck, RotateCcw, ShieldCheck, FlaskConical } from "lucide-react";
import { Card, PageHead, btnPrimary, btnGhost, inputCls, labelCls } from "./ui";
import type { Shipment } from "@/lib/data";
import { fleet } from "@/lib/intel";

type TaskStatus = "Pending Pickup" | "Picked Up" | "Out for Delivery" | "Delivered" | "Failed";
type Task = {
  id:string; tracking:string; kind:"Pickup"|"Delivery"; party:string; address:string; city:string;
  contact:string; phone:string; window:string; weight:string; service:string; status:TaskStatus; note?:string;
};

const initialTasks: Task[] = [
  { id:"t1", tracking:"SS360-88421", kind:"Pickup", party:"Nova Electronics Ltd", address:"1200 W Fulton Market, Suite 400", city:"Chicago, IL", contact:"Jordan Lee", phone:"+1 (312) 555-0148", window:"2:00 – 4:00 PM", weight:"42 kg", service:"Express", status:"Pending Pickup" },
  { id:"t2", tracking:"SS360-88419", kind:"Delivery", party:"GreenLeaf Markets", address:"2201 E Camelback Rd", city:"Phoenix, AZ", contact:"Maria Gomez", phone:"+1 (602) 555-0117", window:"Before 2:15 PM", weight:"18 kg", service:"Priority", status:"Out for Delivery" },
  { id:"t3", tracking:"SS360-88379", kind:"Delivery", party:"Wellness Pharmacy", address:"88 Penn Ave, Suite 12", city:"Pittsburgh, PA", contact:"Dr. Alan Ruiz", phone:"+1 (412) 555-0166", window:"Before 6:00 PM", weight:"12 kg", service:"Priority", status:"Picked Up" },
  { id:"t4", tracking:"SS360-88360", kind:"Pickup", party:"Organic Farms Co", address:"4400 NE Marine Dr", city:"Portland, OR", contact:"Sana Iqbal", phone:"+1 (503) 555-0133", window:"9:00 – 11:00 AM", weight:"28 kg", service:"Priority", status:"Pending Pickup" },
  { id:"t5", tracking:"SS360-88415", kind:"Delivery", party:"City General Hospital", address:"1000 Blythe Blvd, Dock B", city:"Charlotte, NC", contact:"Nurse Station 4", phone:"+1 (704) 555-0175", window:"Before 11:42 AM", weight:"6 kg", service:"Priority", status:"Delivered" },
  { id:"t6", tracking:"SS360-88385", kind:"Delivery", party:"Living Spaces", address:"7800 Shoal Creek Blvd", city:"Austin, TX", contact:"Receiving Desk", phone:"+1 (512) 555-0190", window:"Before 5:00 PM", weight:"34 kg", service:"Standard", status:"Failed", note:"Recipient unavailable" },
];

const FAIL_REASONS = ["Recipient unavailable","Business closed","Incorrect address","Recipient refused delivery","Package damaged","Payment not ready","Access restricted (gate/lock)"];
const statusStyle=(s:TaskStatus)=> s==="Delivered"?"bg-[#E7F3EC] text-[#256B45]":s==="Failed"?"bg-[#FBE8EA] text-[#A4232E]":s==="Out for Delivery"?"bg-[#F6E9EC] text-[#7B2838]":s==="Picked Up"?"bg-[#F4E7E9] text-[#641E2B]":"bg-[#FBF0DD] text-[#9E5E16]";

export function DriverPortal({shipments,toast,setView}:{shipments:Shipment[];toast:(m:string)=>void;setView:(v:any)=>void}){
  const [tasks,setTasks]=useState<Task[]>(initialTasks);
  const [tab,setTab]=useState<"active"|"pickups"|"completed">("active");
  const [online,setOnline]=useState(true);
  const [podFor,setPodFor]=useState<Task|null>(null);
  const [failFor,setFailFor]=useState<Task|null>(null);
  const [detailFor,setDetailFor]=useState<Task|null>(null);
  const [failureReason,setFailureReason]=useState(FAIL_REASONS[0]);
  const [failureNote,setFailureNote]=useState("");
  const [pod,setPod]=useState({recipient:"",signature:"",otp:"",photo:true,liveGps:true});
  const driver=fleet[0];

  const advance=(t:Task)=>{
    if(t.status==="Pending Pickup"){ update(t.id,"Picked Up"); toast(`${t.kind} marked complete for ${t.tracking}`); }
    else if(t.status==="Picked Up"){ update(t.id,"Out for Delivery"); toast(`${t.tracking} is now out for delivery — receiver notified`); }
    else if(t.status==="Out for Delivery"){ setPodFor(t); setPod({recipient:t.contact,signature:"",otp:"",photo:true,liveGps:true}); }
  };
  const update=(id:string,status:TaskStatus,note?:string)=>setTasks(prev=>prev.map(t=>t.id===id?{...t,status,note}:t));
  const submitPod=()=>{
    if(!podFor) return;
    if(!pod.recipient.trim()||!pod.signature.trim()){ toast("Recipient name and signature are required for proof of delivery"); return; }
    update(podFor.id,"Delivered");
    toast(`Delivery completed for ${podFor.tracking} · POD captured${pod.photo?" · photo attached":""}`);
    setPodFor(null);
  };
  const submitFail=()=>{
    if(!failFor) return;
    update(failFor.id,"Failed",failureReason);
    toast(`Exception raised for ${failFor.tracking} — ${failureReason}. Dispatch notified.`);
    setFailFor(null); setFailureNote("");
  };

  const filtered = tasks.filter(t=> tab==="active"? t.status!=="Delivered" && t.status!=="Failed" : tab==="pickups"? t.kind==="Pickup" : t.status==="Delivered"||t.status==="Failed");
  const completed = tasks.filter(t=>t.status==="Delivered").length;
  const stops = tasks.filter(t=>t.kind==="Delivery").length;
  const progress = Math.round((completed/Math.max(1,stops))*100);

  return (
    <div className="anim-in max-w-5xl mx-auto">
      <PageHead title="Driver Portal" sub="Mobile-first driver workspace · every action is simulated for demo" actions={<>
        <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-bold bg-[#FBF0DD] text-[#9E5E16] border border-[#9E5E16]/20 px-3 py-2 rounded-xl"><FlaskConical size={13}/> SAMPLE DRIVER DATA</span>
        <button onClick={()=>{setOnline(!online);toast(online?"You are now Offline — no new tasks will be assigned":"You are Online — receiving new tasks");}} className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-[13px] font-bold transition-all cursor-pointer ${online?"bg-[#256B45] hover:bg-[#1E5637] text-[#FFFDF8]":"bg-[#EAE0CE] text-[#302421] hover:bg-[#DFD2BC]"}`}><span className={`w-2 h-2 rounded-full ${online?"bg-[#FFFDF8] pulse-dot":"bg-[#81736D]"}`}/>{online?"Online":"Offline"}</button>
      </>}/>

      <div className="grid lg:grid-cols-3 gap-5 items-start">
        {/* Profile + route */}
        <div className="space-y-4">
          <Card className="overflow-hidden">
            <div className="bg-gradient-to-br from-[#49131F] via-[#591725] to-[#641E2B] p-5 text-[#F8F3E9]">
              <div className="flex items-center gap-3">
                <div className="w-14 h-14 rounded-2xl bg-[#641E2B] border border-[#B8757D]/45 flex items-center justify-center text-[17px] font-bold text-[#FFFDF8]">{driver.avatar}</div>
                <div className="min-w-0"><div className="font-display font-bold text-[17px] text-[#FFFDF8] truncate">{driver.name}</div><div className="text-[11px] text-[#E6D6D0]/85">{driver.vehicle}</div><div className="mono text-[11px] text-[#D9A1A8]">{driver.plate}</div></div>
              </div>
              <div className="grid grid-cols-3 gap-2 mt-4 text-center">
                <div className="bg-[#360C15]/55 border border-[#B8757D]/25 rounded-xl py-2"><div className="font-bold text-[14px] flex items-center justify-center gap-1"><Star size={11} className="text-[#E6B89C] fill-[#E6B89C]"/>{driver.rating}</div><div className="text-[8px] font-bold uppercase text-[#D9A1A8]">Rating</div></div>
                <div className="bg-[#360C15]/55 border border-[#B8757D]/25 rounded-xl py-2"><div className="font-bold text-[14px]">{driver.onTime}%</div><div className="text-[8px] font-bold uppercase text-[#D9A1A8]">On-time</div></div>
                <div className="bg-[#360C15]/55 border border-[#B8757D]/25 rounded-xl py-2"><div className="font-bold text-[14px]">{progress}%</div><div className="text-[8px] font-bold uppercase text-[#D9A1A8]">Route done</div></div>
              </div>
            </div>
            <div className="p-4 space-y-2.5 text-[12px]">
              <div className="flex items-center justify-between"><span className="text-[#81736D] flex items-center gap-1.5"><Phone size={12}/>Phone</span><span className="font-bold text-[#302421]">{driver.phone}</span></div>
              <div className="flex items-center justify-between"><span className="text-[#81736D] flex items-center gap-1.5"><Mail size={12}/>Email</span><span className="font-bold text-[#302421] truncate">marcus.webb@shipsmart360.com</span></div>
              <div className="flex items-center justify-between"><span className="text-[#81736D] flex items-center gap-1.5"><MapPin size={12}/>Home hub</span><span className="font-bold text-[#302421]">{driver.hub}</span></div>
              <div className="flex items-center justify-between"><span className="text-[#81736D] flex items-center gap-1.5"><Clock size={12}/>Shift ends</span><span className="font-bold text-[#302421]">5h 05m</span></div>
              <div className="flex items-center justify-between"><span className="text-[#81736D] flex items-center gap-1.5"><Boxes size={12}/>Capacity</span><span className="font-bold text-[#302421]">{driver.usedKg}/{driver.capacityKg} kg</span></div>
            </div>
          </Card>

          <Card className="p-4">
            <h3 className="font-display font-bold text-[14px] text-[#302421] mb-2.5 flex items-center gap-1.5"><Navigation size={14} className="text-[#641E2B]"/> Today's Route</h3>
            <div className="space-y-0">
              {tasks.slice(0,5).map((t,i)=>(
                <div key={t.id} className="flex gap-3">
                  <div className="flex flex-col items-center"><div className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${t.status==="Delivered"?"bg-[#256B45] text-[#FFFDF8]":t.status==="Failed"?"bg-[#A4232E] text-[#FFFDF8]":"bg-[#49131F] text-[#FFFDF8]"}`}><span className="text-[9px] font-bold">{i+1}</span></div>{i<4&&<div className="w-0.5 h-7 bg-[#E8DED0]"/>}</div>
                  <div className="pb-2 min-w-0"><div className="text-[11px] font-bold text-[#302421] truncate">{t.city}</div><div className="text-[10px] text-[#81736D] truncate">{t.kind} · {t.window}</div></div>
                </div>
              ))}
            </div>
            <button className={btnGhost+" w-full justify-center mt-2 !py-2 !text-[11px]"} onClick={()=>toast("Navigation opened in driver app (simulated) — turn-by-turn to next stop")}><Navigation size={13}/> Optimize route</button>
            <div className="mt-3 flex items-center gap-2 text-[10px] text-[#81736D] font-semibold"><Signal size={11}/><BatteryFull size={11}/><span>Driver app v4.2.1 · GPS active · simulated</span></div>
          </Card>
        </div>

        {/* Tasks */}
        <div className="lg:col-span-2 space-y-4">
          <Card className="overflow-hidden">
            <div className="p-4 border-b border-[#E8DED0] flex flex-wrap items-center gap-2 bg-[#F8F3E9]/60">
              <div className="flex gap-1.5 flex-1">{([["active","Active tasks"],["pickups","Pickups"],["completed","Completed"]] as const).map(([k,l])=>(
                <button key={k} onClick={()=>setTab(k)} className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold transition-all cursor-pointer ${tab===k?"bg-[#49131F] text-[#F8F3E9] shadow-sm":"bg-[#F3ECE0] text-[#81736D] hover:text-[#302421]"}`}>{l}</button>
              ))}</div>
              <span className="text-[11px] font-bold text-[#81736D]">{filtered.length} shown</span>
            </div>
            <div className="divide-y divide-[#E8DED0]/60">
              {filtered.map(t=>(
                <div key={t.id} className="p-4 hover:bg-[#F8F3E9]/45 transition-colors">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap"><span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-[#F3ECE0] text-[#81736D]">{t.kind.toUpperCase()}</span><span className="mono text-[11px] font-bold text-[#641E2B]">{t.tracking}</span><span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${statusStyle(t.status)}`}>{t.status.toUpperCase()}</span></div>
                      <div className="font-bold text-[14px] text-[#302421] mt-1.5">{t.party}</div>
                      <div className="text-[11px] text-[#81736D] flex items-start gap-1 mt-0.5"><MapPin size={11} className="mt-0.5 shrink-0"/><span>{t.address}, {t.city}</span></div>
                      <div className="text-[11px] text-[#81736D] flex items-center gap-1"><User size={11}/>{t.contact} · <Phone size={10}/>{t.phone}</div>
                      <div className="text-[10px] text-[#81736D] font-semibold mt-1">{t.service} · {t.weight} · {t.window}</div>
                      {t.note && <div className="text-[10px] font-bold text-[#A4232E] mt-1">Exception: {t.note}</div>}
                    </div>
                    <button onClick={()=>setDetailFor(t)} className="p-2 rounded-lg hover:bg-[#F3ECE0] text-[#81736D] shrink-0 cursor-pointer"><ChevronRight size={16}/></button>
                  </div>
                  {t.status!=="Delivered" && (
                    <div className="flex flex-wrap gap-2 mt-3">
                      {t.status==="Pending Pickup" && <button className={btnPrimary+" !py-2 !text-[11px]"} onClick={()=>advance(t)}><PackageCheck size={13}/> Mark pickup completed</button>}
                      {t.status==="Picked Up" && <button className={btnPrimary+" !py-2 !text-[11px]"} onClick={()=>advance(t)}><Truck size={13}/> Mark out for delivery</button>}
                      {t.status==="Out for Delivery" && (
                        <button className={btnPrimary+" !py-2 !text-[11px]"} onClick={()=>advance(t)}><CheckCircle2 size={13}/> Complete delivery</button>
                      )}
                      <button className={btnGhost+" !py-2 !text-[11px]"} onClick={()=>toast("Navigation started to "+t.address+" (simulated)")}><Navigation size={13}/> Navigate</button>
                      {t.status!=="Failed" && <button className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FBE8EA] text-[#A4232E] text-[11px] font-bold hover:bg-[#F5D3D7] transition cursor-pointer" onClick={()=>{setFailFor(t);setFailureReason(FAIL_REASONS[0]);}}><AlertTriangle size={13}/> Report failed delivery</button>}
                      {t.status==="Failed" && <button className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FBF0DD] text-[#9E5E16] text-[11px] font-bold hover:bg-[#F6E4C5] transition cursor-pointer" onClick={()=>{update(t.id,"Pending Pickup");toast(t.tracking+" re-attempt scheduled — back to task list");}}><RotateCcw size={13}/> Re-attempt tomorrow</button>}
                    </div>
                  )}
                  {t.status==="Delivered" && <div className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-bold text-[#256B45]"><ShieldCheck size={13}/> Proof of delivery captured</div>}
                </div>
              ))}
              {filtered.length===0 && <div className="p-10 text-center text-[13px] text-[#81736D] font-medium">No tasks in this view.</div>}
            </div>
          </Card>

          <div className="grid sm:grid-cols-3 gap-3">
            {[{l:"Deliveries today",v:stops,i:Truck,c:"#641E2B"},{l:"Completed",v:completed,i:CheckCircle2,c:"#256B45"},{l:"Exceptions",v:tasks.filter(t=>t.status==="Failed").length,i:AlertTriangle,c:"#A4232E"}].map(k=>{const I=k.i;return (
              <Card key={k.l} className="p-4 flex items-center justify-between"><div><div className="text-[10px] font-bold uppercase text-[#81736D]">{k.l}</div><div className="font-display text-[22px] font-bold" style={{color:k.c}}>{k.v}</div></div><I size={18} style={{color:k.c}}/></Card>
            );})}
          </div>
          <Card className="p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="text-[12px] text-[#81736D]"><b className="text-[#302421]">TrustProof passport</b> is auto-generated for every completed delivery — see the full chain in the TrustProof module.</div>
            <button className={btnGhost+" !py-2 !text-[11px]"} onClick={()=>setView("trustproof")}><ShieldCheck size={13}/> Open TrustProof</button>
          </Card>
        </div>
      </div>

      {/* POD modal */}
      {podFor && (
        <div className="fixed inset-0 z-50 bg-[#302421]/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={()=>setPodFor(null)}>
          <div className="bg-[#FFFDF8] border border-[#E8DED0] w-full max-w-md rounded-t-3xl sm:rounded-3xl max-h-[92vh] overflow-y-auto shadow-2xl anim-in" onClick={e=>e.stopPropagation()}>
            <div className="p-5 border-b border-[#E8DED0] flex items-start justify-between"><div><div className="mono text-[12px] font-bold text-[#641E2B]">{podFor.tracking}</div><h3 className="font-display font-bold text-[18px] text-[#302421]">Proof of Delivery</h3></div><button onClick={()=>setPodFor(null)} className="p-2 rounded-lg hover:bg-[#F3ECE0] text-[#81736D]"><X size={18}/></button></div>
            <div className="p-5 space-y-4">
              <div><label className={labelCls}>Recipient name</label><input className={inputCls} value={pod.recipient} onChange={e=>setPod({...pod,recipient:e.target.value})} placeholder="Person receiving the parcel"/></div>
              <div><label className={labelCls}>OTP from receiver</label><input className={inputCls+" mono"} value={pod.otp} onChange={e=>setPod({...pod,otp:e.target.value.replace(/\D/g,"").slice(0,6)})} placeholder="6-digit code" inputMode="numeric"/></div>
              <div>
                <label className={labelCls}>Signature</label>
                <div className="relative border-2 border-dashed border-[#E8DED0] rounded-xl h-28 bg-[#F8F3E9] flex items-center justify-center">
                  <input value={pod.signature} onChange={e=>setPod({...pod,signature:e.target.value})} placeholder="Type full name to sign" className="w-full bg-transparent text-center font-[cursive] text-[18px] text-[#49131F] placeholder:text-[#81736D]/60 focus:outline-none px-3"/>
                  <PenLine size={14} className="absolute bottom-2 right-2 text-[#B8757D]"/>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button onClick={()=>setPod({...pod,photo:!pod.photo})} className={`rounded-xl border-2 border-dashed p-3 text-center transition cursor-pointer ${pod.photo?"border-[#256B45]/50 bg-[#E7F3EC]":"border-[#E8DED0] bg-[#F8F3E9]"}`}><Camera size={18} className={pod.photo?"text-[#256B45]":"text-[#81736D]"}/><div className={`text-[10px] font-bold mt-1 ${pod.photo?"text-[#256B45]":"text-[#81736D]"}`}>{pod.photo?"Photo attached":"Attach photo"}</div><div className="text-[9px] text-[#81736D]">Placeholder</div></button>
                <button onClick={()=>setPod({...pod,liveGps:!pod.liveGps})} className={`rounded-xl border-2 border-dashed p-3 text-center transition cursor-pointer ${pod.liveGps?"border-[#641E2B]/45 bg-[#F6ECEE]":"border-[#E8DED0] bg-[#F8F3E9]"}`}><MapPin size={18} className={pod.liveGps?"text-[#641E2B]":"text-[#81736D]"}/><div className={`text-[10px] font-bold mt-1 ${pod.liveGps?"text-[#641E2B]":"text-[#81736D]"}`}>{pod.liveGps?"GPS captured":"Capture GPS"}</div><div className="text-[9px] text-[#81736D]">32.78° N, 96.80° W</div></button>
              </div>
              <div className="bg-[#FBF0DD] border border-[#9E5E16]/25 rounded-xl p-3 text-[10px] text-[#9E5E16] flex gap-2"><FlaskConical size={12} className="shrink-0 mt-0.5"/><span>Simulated capture: signature, photograph and GPS are placeholders for this prototype.</span></div>
            </div>
            <div className="p-5 border-t border-[#E8DED0] flex gap-2"><button className={btnGhost+" flex-1 justify-center"} onClick={()=>setPodFor(null)}>Cancel</button><button className={btnPrimary+" flex-1 justify-center"} onClick={submitPod}><CheckCircle2 size={15}/> Complete delivery</button></div>
          </div>
        </div>
      )}

      {/* Failed delivery modal */}
      {failFor && (
        <div className="fixed inset-0 z-50 bg-[#302421]/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={()=>setFailFor(null)}>
          <div className="bg-[#FFFDF8] border border-[#E8DED0] w-full max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl anim-in" onClick={e=>e.stopPropagation()}>
            <div className="p-5 border-b border-[#E8DED0] flex items-start justify-between"><div><div className="mono text-[12px] font-bold text-[#641E2B]">{failFor.tracking}</div><h3 className="font-display font-bold text-[18px] text-[#302421]">Report Failed Delivery</h3></div><button onClick={()=>setFailFor(null)} className="p-2 rounded-lg hover:bg-[#F3ECE0] text-[#81736D]"><X size={18}/></button></div>
            <div className="p-5 space-y-3">
              <div><label className={labelCls}>Reason</label><div className="space-y-1.5">{FAIL_REASONS.map(r=>(
                <button key={r} onClick={()=>setFailureReason(r)} className={`w-full text-left px-3 py-2 rounded-xl text-[12px] font-semibold border transition cursor-pointer ${failureReason===r?"border-[#A4232E]/50 bg-[#FBE8EA] text-[#A4232E]":"border-[#E8DED0] bg-[#FFFFFF] text-[#302421] hover:bg-[#F8F3E9]"}`}>{r}</button>
              ))}</div></div>
              <div><label className={labelCls}>Notes (optional)</label><textarea value={failureNote} onChange={e=>setFailureNote(e.target.value)} rows={2} className={inputCls} placeholder="Access details, contact attempts…"/></div>
            </div>
            <div className="p-5 border-t border-[#E8DED0] flex gap-2"><button className={btnGhost+" flex-1 justify-center"} onClick={()=>setFailFor(null)}>Cancel</button><button className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#A4232E] hover:bg-[#8A1B25] text-[#FFFDF8] text-[13px] font-semibold cursor-pointer" onClick={submitFail}><AlertTriangle size={15}/> Submit exception</button></div>
          </div>
        </div>
      )}

      {/* Task detail modal */}
      {detailFor && (
        <div className="fixed inset-0 z-50 bg-[#302421]/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={()=>setDetailFor(null)}>
          <div className="bg-[#FFFDF8] border border-[#E8DED0] w-full max-w-md rounded-t-3xl sm:rounded-3xl shadow-2xl anim-in" onClick={e=>e.stopPropagation()}>
            <div className="p-5 border-b border-[#E8DED0] flex items-start justify-between"><div><div className="mono text-[12px] font-bold text-[#641E2B]">{detailFor.tracking}</div><h3 className="font-display font-bold text-[18px] text-[#302421]">{detailFor.party}</h3></div><button onClick={()=>setDetailFor(null)} className="p-2 rounded-lg hover:bg-[#F3ECE0] text-[#81736D]"><X size={18}/></button></div>
            <div className="p-5 space-y-3 text-[12px]">
              {[["Task type",detailFor.kind],["Status",detailFor.status],["Address",`${detailFor.address}, ${detailFor.city}`],["Contact",detailFor.contact],["Phone",detailFor.phone],["Window",detailFor.window],["Service",detailFor.service],["Weight",detailFor.weight]].map(([k,v])=>(
                <div key={k} className="flex justify-between gap-3"><span className="text-[#81736D] shrink-0">{k}</span><span className="font-bold text-[#302421] text-right">{v}</span></div>
              ))}
              <button className={btnPrimary+" w-full justify-center"} onClick={()=>{toast("Calling "+detailFor.contact+"… (simulated)");}}><Phone size={14}/> Call customer</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
