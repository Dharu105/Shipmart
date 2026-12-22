"use client";
import { useState } from "react";
import { Search, Download, Eye, X, MapPin, Package, DollarSign, Weight, User, Calendar, Truck, CheckCircle2, Printer, Share2, Copy, Ban, RotateCcw, Phone, Mail, Ruler, Boxes, Scale, Navigation, ChevronDown } from "lucide-react";
import { Card, Badge, PageHead, btnPrimary, btnGhost, inputCls } from "./ui";
import { statusColor, detailFor, journeyFor, type Shipment } from "@/lib/data";
import { ShippingLabel, printLabel } from "./shipping-label";
import type { View } from "./layout";

const FILTERS = ["All","In Transit","Delivered","Pending","Out for Delivery","Failed","Processing","Returned"];

export function ShipmentsView({shipments,setView,toast,onTrack}:{shipments:Shipment[];setView:(v:View)=>void;toast:(m:string)=>void;onTrack?:(tracking:string)=>void}){
  const [q,setQ]=useState("");
  const [filter,setFilter]=useState("All");
  const [serviceFilter,setServiceFilter]=useState("All");
  const [sort,setSort]=useState("newest");
  const [selected,setSelected]=useState<Shipment|null>(null);
  const [showLabel,setShowLabel]=useState(false);
  const [page,setPage]=useState(1);

  const filtered = shipments.filter(s=>{
    const okStatus = filter==="All"||s.status===filter;
    const okService = serviceFilter==="All"||s.service===serviceFilter;
    const ql=q.toLowerCase();
    const okQ = !ql || s.tracking.toLowerCase().includes(ql)||s.shipper.toLowerCase().includes(ql)||s.receiver.toLowerCase().includes(ql)||s.origin.toLowerCase().includes(ql)||s.destination.toLowerCase().includes(ql);
    return okStatus&&okService&&okQ;
  }).sort((a,b)=> sort==="cost-desc"? b.cost-a.cost : sort==="cost-asc"? a.cost-b.cost : sort==="oldest"? a.id.localeCompare(b.id) : b.id.localeCompare(a.id));

  const perPage=8;
  const pages=Math.max(1,Math.ceil(filtered.length/perPage));
  const rows=filtered.slice((page-1)*perPage,page*perPage);
  const counts = { total:shipments.length, transit:shipments.filter(s=>s.status==="In Transit").length, delivered:shipments.filter(s=>s.status==="Delivered").length, failed:shipments.filter(s=>s.status==="Failed").length };

  const exportCsv=()=>{
    const header="Tracking ID,Sender,Receiver,Booking Date,Destination,Status,Service Type,Cost\n";
    const body=filtered.map(s=>[s.tracking,s.shipper,s.receiver,s.date,s.destination,s.status,s.service,s.cost].join(",")).join("\n");
    const blob=new Blob([header+body],{type:"text/csv"});
    const url=URL.createObjectURL(blob);
    const a=document.createElement("a"); a.href=url; a.download="shipments.csv"; a.click(); URL.revokeObjectURL(url);
    toast("Exported "+filtered.length+" shipments to CSV");
  };

  const selDetail = selected ? detailFor(selected) : null;
  const selJourney = selected ? journeyFor(selected) : [];

  return (
    <div className="anim-in">
      <PageHead title="Shipments" sub={`${filtered.length} shipments · Search, filter & manage every booking`} actions={<><button className={btnGhost} onClick={exportCsv}><Download size={15}/> Export CSV</button><button className={btnPrimary} onClick={()=>setView("book")}><Package size={15}/> New Shipment</button></>}/>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 mb-5">
        {[{l:"Total Shipments",v:counts.total,c:"#641E2B"},{l:"In Transit",v:counts.transit,c:"#7B2838"},{l:"Delivered",v:counts.delivered,c:"#256B45"},{l:"Failed",v:counts.failed,c:"#A4232E"}].map(c=>(
          <Card key={c.l} className="p-4 flex items-center justify-between hover:border-[#B8757D]/50 transition-colors"><div><div className="text-[11px] font-bold text-[#81736D] uppercase tracking-wider">{c.l}</div><div className="font-display text-[24px] font-bold mt-1" style={{color:c.c}}>{c.v}</div></div><div className="w-2 h-10 rounded-full" style={{background:c.c}}/></Card>
        ))}
      </div>
      <Card className="overflow-hidden">
        <div className="p-4 border-b border-[#E8DED0] flex flex-wrap gap-3 items-center bg-[#FFFDF8]">
          <div className="relative flex-1 min-w-[220px] max-w-sm"><Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#81736D]"/><input value={q} onChange={e=>{setQ(e.target.value);setPage(1);}} placeholder="Search tracking ID, sender, receiver, city…" className={inputCls+" pl-10"}/></div>
          <div className="flex gap-1.5 flex-wrap">{FILTERS.map(f=><button key={f} onClick={()=>{setFilter(f);setPage(1);}} className={`px-3 py-1.5 rounded-full text-[11px] font-bold transition-all cursor-pointer ${filter===f?"bg-[#49131F] text-[#F8F3E9] shadow-sm":"bg-[#F3ECE0] text-[#81736D] hover:text-[#302421] hover:bg-[#EAE0CE]"}`}>{f}</button>)}</div>
          <div className="flex gap-2 ml-auto">
            <select value={serviceFilter} onChange={e=>{setServiceFilter(e.target.value);setPage(1);}} className={inputCls+" !w-auto !py-2 !text-[12px]"}><option value="All">All Services</option><option>Standard</option><option>Express</option><option>Priority</option></select>
            <div className="relative"><select value={sort} onChange={e=>setSort(e.target.value)} className={inputCls+" !w-auto !py-2 !text-[12px] !pr-8 appearance-none"}><option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="cost-desc">Cost: High → Low</option><option value="cost-asc">Cost: Low → High</option></select><ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#81736D] pointer-events-none"/></div>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-[13px] min-w-[900px]">
            <thead><tr className="text-left text-[11px] uppercase tracking-wider text-[#81736D] bg-[#F8F3E9]/85 border-b border-[#E8DED0]"><th className="px-5 py-3.5 font-bold">Tracking ID</th><th className="px-3 py-3.5 font-bold">Sender</th><th className="px-3 py-3.5 font-bold">Receiver</th><th className="px-3 py-3.5 font-bold">Booking Date</th><th className="px-3 py-3.5 font-bold">Destination</th><th className="px-3 py-3.5 font-bold">Status</th><th className="px-3 py-3.5 font-bold">Service Type</th><th className="px-3 py-3.5 font-bold">Cost</th><th className="px-3 py-3.5"/></tr></thead>
            <tbody>
              {rows.map(s=>(
                <tr key={s.id} className="border-b border-[#E8DED0]/60 hover:bg-[#F6ECEE]/55 transition-colors cursor-pointer" onClick={()=>{setSelected(s);setShowLabel(false);}}>
                  <td className="px-5 py-3.5"><span className="mono text-[12px] font-bold text-[#641E2B]">{s.tracking}</span><div className="text-[11px] text-[#81736D]">{s.hub}</div></td>
                  <td className="px-3 py-3.5"><div className="font-semibold text-[#302421] text-[12px]">{s.shipper}</div><div className="text-[11px] text-[#81736D]">{s.origin}</div></td>
                  <td className="px-3 py-3.5"><div className="font-semibold text-[#302421] text-[12px]">{s.receiver}</div><div className="text-[11px] text-[#81736D]">{s.destination}</div></td>
                  <td className="px-3 py-3.5 text-[12px] text-[#302421] font-medium whitespace-nowrap">{s.date}</td>
                  <td className="px-3 py-3.5 text-[12px] text-[#302421] font-medium">{s.destination}</td>
                  <td className="px-3 py-3.5"><Badge status={s.status}/></td>
                  <td className="px-3 py-3.5"><span className="text-[11px] font-bold px-2.5 py-1 rounded-lg" style={{background:s.service==="Express"?"#F4E7E9":s.service==="Priority"?"#FBF0DD":"#F3ECE0",color:s.service==="Express"?"#641E2B":s.service==="Priority"?"#9E5E16":"#81736D"}}>{s.service}</span></td>
                  <td className="px-3 py-3.5 font-bold text-[#302421]">${s.cost}</td>
                  <td className="px-3 py-3.5"><button onClick={e=>{e.stopPropagation();setSelected(s);setShowLabel(false);}} className="p-2 rounded-lg hover:bg-[#F3ECE0] text-[#81736D] hover:text-[#641E2B] transition-colors"><Eye size={16}/></button></td>
                </tr>
              ))}
              {rows.length===0 && <tr><td colSpan={9} className="px-5 py-12 text-center text-[#81736D] text-[13px] font-medium">No shipments match your search. <button className="text-[#641E2B] font-bold underline" onClick={()=>{setQ("");setFilter("All");setServiceFilter("All");}}>Clear filters</button></td></tr>}
            </tbody>
          </table>
        </div>
        <div className="px-5 py-3.5 flex items-center justify-between border-t border-[#E8DED0] bg-[#FFFDF8]">
          <span className="text-[12px] text-[#81736D] font-medium">Showing {rows.length} of {filtered.length}</span>
          <div className="flex gap-1.5">{Array.from({length:pages},(_,i)=>i+1).map(p=><button key={p} onClick={()=>setPage(p)} className={`w-8 h-8 rounded-lg text-[12px] font-bold transition-all cursor-pointer ${page===p?"bg-[#49131F] text-[#F8F3E9] shadow-sm":"bg-[#F3ECE0] text-[#81736D] hover:bg-[#EAE0CE] hover:text-[#302421]"}`}>{p}</button>)}</div>
        </div>
      </Card>

      {selected && selDetail && (
        <div className="fixed inset-0 z-50 bg-[#302421]/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={()=>setSelected(null)}>
          <div className="bg-[#FFFDF8] border border-[#E8DED0] w-full max-w-2xl rounded-t-3xl sm:rounded-3xl max-h-[92vh] overflow-y-auto shadow-2xl anim-in" onClick={e=>e.stopPropagation()}>
            <div className="p-6 border-b border-[#E8DED0] flex items-start justify-between sticky top-0 bg-[#FFFDF8] z-10">
              <div><div className="mono text-[13px] font-bold text-[#641E2B]">{selected.tracking}</div><h3 className="font-display font-bold text-[20px] text-[#302421] mt-0.5">{selected.shipper} → {selected.receiver}</h3><div className="text-[12px] text-[#81736D] mt-0.5">Booked {selDetail.bookingDate} · {selected.origin} → {selected.destination}</div></div>
              <button onClick={()=>setSelected(null)} className="p-2 rounded-xl hover:bg-[#F3ECE0] text-[#81736D] shrink-0"><X size={18}/></button>
            </div>
            <div className="p-6 space-y-5">
              <div className="flex items-center justify-between flex-wrap gap-2"><Badge status={selected.status}/><span className="text-[12px] font-bold text-[#81736D]">{selected.service} Service · ETA {selected.eta}</span></div>
              <div>
                <div className="flex justify-between text-[11px] font-bold text-[#81736D] mb-2"><span>{selected.origin}</span><span>{selected.progress}%</span><span>{selected.destination}</span></div>
                <div className="h-2.5 bg-[#F3ECE0] rounded-full overflow-hidden"><div className="h-full rounded-full transition-all" style={{width:`${selected.progress}%`,background:statusColor(selected.status)}}/></div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div className="bg-[#F8F3E9]/70 border border-[#E8DED0] rounded-2xl p-4">
                  <div className="text-[10px] font-bold uppercase tracking-widest text-[#81736D] mb-2">Sender</div>
                  <div className="font-bold text-[13px] text-[#302421]">{selDetail.senderName}</div>
                  <div className="text-[12px] text-[#81736D] mt-0.5">{selDetail.senderAddress}, {selDetail.senderCity} · PIN {selDetail.senderPin}</div>
                  <div className="text-[12px] text-[#81736D] flex items-center gap-1.5 mt-1"><Phone size={11}/>{selDetail.senderPhone}</div>
                  <div className="text-[12px] text-[#81736D] flex items-center gap-1.5"><Mail size={11}/>{selDetail.senderEmail}</div>
                </div>
                <div className="bg-[#F6ECEE]/60 border border-[#B8757D]/30 rounded-2xl p-4">
                  <div className="text-[10px] font-bold uppercase tracking-widest text-[#641E2B] mb-2">Receiver</div>
                  <div className="font-bold text-[13px] text-[#302421]">{selDetail.receiverName}</div>
                  <div className="text-[12px] text-[#81736D] mt-0.5">{selDetail.receiverAddress}, {selDetail.receiverCity} · PIN {selDetail.receiverPin}</div>
                  <div className="text-[12px] text-[#81736D] flex items-center gap-1.5 mt-1"><Phone size={11}/>{selDetail.receiverPhone}</div>
                  <div className="text-[12px] text-[#81736D] flex items-center gap-1.5"><Mail size={11}/>{selDetail.receiverEmail}</div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[{i:Package,l:"Description",v:selDetail.description},{i:Scale,l:"Actual Weight",v:selDetail.actualWeight+" kg"},{i:Ruler,l:"Dimensions",v:`${selDetail.lengthCm}×${selDetail.widthCm}×${selDetail.heightCm} cm`},{i:Boxes,l:"Packages",v:String(selDetail.numPackages)},{i:Weight,l:"Volumetric",v:selDetail.volumetricWeight+" kg"},{i:Scale,l:"Chargeable",v:selDetail.chargeableWeight+" kg"},{i:Calendar,l:"Pickup",v:selDetail.pickupDate},{i:Truck,l:"Driver",v:selected.driver}].map(x=>{
                  const I=x.i; return <div key={x.l} className="bg-[#F8F3E9] border border-[#E8DED0]/70 rounded-xl p-3"><div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-[#81736D]"><I size={11}/>{x.l}</div><div className="text-[12px] font-bold text-[#302421] mt-1 leading-snug">{x.v}</div></div>;
                })}
              </div>

              <div className="bg-[#F8F3E9] border border-[#E8DED0] rounded-2xl p-4">
                <div className="text-[10px] font-bold uppercase tracking-widest text-[#81736D] mb-2">Price Breakdown</div>
                <div className="space-y-1.5 text-[12px]">
                  <div className="flex justify-between"><span className="text-[#81736D]">Base rate</span><span className="font-bold text-[#302421]">${selDetail.price.base.toFixed(2)}</span></div>
                  <div className="flex justify-between"><span className="text-[#81736D]">Weight charge ({selDetail.chargeableWeight} kg × ${selDetail.price.ratePerKg})</span><span className="font-bold text-[#302421]">${selDetail.price.weightCharge.toFixed(2)}</span></div>
                  <div className="flex justify-between"><span className="text-[#81736D]">Fuel + Insurance + Pickup + Handling</span><span className="font-bold text-[#302421]">${(selDetail.price.fuel+selDetail.price.insurance+selDetail.price.pickupFee+selDetail.price.handling).toFixed(2)}</span></div>
                  <div className="flex justify-between border-t border-[#E8DED0] pt-2"><span className="font-bold text-[#302421]">Total</span><span className="font-bold text-[#641E2B]">${selected.cost}</span></div>
                </div>
              </div>

              <div>
                <div className="text-[10px] font-bold uppercase tracking-widest text-[#81736D] mb-3">Journey Progress</div>
                <div className="flex items-center">
                  {selJourney.map((j,i)=>(
                    <div key={j.stage} className="flex-1 flex flex-col items-center relative">
                      {i>0 && <div className={`absolute top-3 -left-1/2 w-full h-0.5 ${j.state!=="upcoming"?"bg-[#256B45]":"bg-[#E8DED0]"}`}/>}
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center z-10 ${j.state==="done"?"bg-[#256B45] text-[#FFFDF8]":j.state==="current"?"bg-[#641E2B] text-[#FFFDF8]":"bg-[#F3ECE0] text-[#81736D]"}`}>{j.state==="done"?<CheckCircle2 size={12}/>:<span className="text-[9px] font-bold">{i+1}</span>}</div>
                      <span className="text-[8px] font-bold text-[#81736D] mt-1.5 text-center leading-tight px-0.5">{j.stage}</span>
                    </div>
                  ))}
                </div>
              </div>

              {showLabel && <ShippingLabel shipment={selected}/>}
              <div className="flex gap-2 flex-wrap">
                <button className={btnPrimary+" flex-1 justify-center"} onClick={()=>{ setSelected(null); if(onTrack) onTrack(selected.tracking); else setView("tracking"); }}><Navigation size={15}/> Track Live</button>
                <button className={btnGhost} onClick={()=>printLabel(selected)}><Printer size={15}/> Print Label</button>
                <button className={btnGhost} onClick={()=>setShowLabel(!showLabel)}><Eye size={15}/> {showLabel?"Hide":"View"} Label</button>
                <button className={btnGhost} onClick={()=>{ navigator.clipboard?.writeText(selected.tracking); toast("Tracking ID copied: "+selected.tracking); }}><Copy size={15}/> Copy ID</button>
                <button className={btnGhost} onClick={()=>toast("Tracking link shared with receiver")}><Share2 size={15}/> Share</button>
                {selected.status!=="Delivered" && <button className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FBE8EA] text-[#A4232E] text-[13px] font-semibold hover:bg-[#F5D3D7] transition cursor-pointer" onClick={()=>toast("Cancellation requested for "+selected.tracking)}><Ban size={15}/> Cancel</button>}
                {selected.status==="Failed" && <button className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FBF0DD] text-[#9E5E16] text-[13px] font-semibold hover:bg-[#F6E4C5] transition cursor-pointer" onClick={()=>toast("Return initiated for "+selected.tracking)}><RotateCcw size={15}/> Return</button>}
              </div>
              <div className="bg-[#E7F3EC] border border-[#256B45]/20 rounded-xl p-3.5 flex gap-3 text-[12px] text-[#256B45]"><CheckCircle2 size={16} className="shrink-0 mt-0.5"/><span>Proof of delivery available · Signature captured · Photo verified</span></div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
