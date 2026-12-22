"use client";
import { useState, useEffect } from "react";
import { Sidebar, Topbar, type View } from "@/components/layout";
import { Overview } from "@/components/views-overview";
import { ShipmentsView } from "@/components/views-shipments";
import { BookView } from "@/components/views-book";
import { BulkView, DispatchView, DriversView, IntelligenceView, SettingsView } from "@/components/views-ops";
import { TrackingView } from "@/components/views-tracking";
import { SmartDispatchAutopilot, ReadinessEngine } from "@/components/views-autopilot";
import { DriverPortal } from "@/components/views-driver";
import { TrustProof } from "@/components/views-trustproof";
import { HubsView } from "@/components/views-hub";
import { ExceptionsView } from "@/components/views-exceptions";
import { ReportsView } from "@/components/views-reports";
import { type Shipment } from "@/lib/data";
import { AlertCircle, CheckCircle2, X } from "lucide-react";

export default function Home(){
  const [view,setView]=useState<View>("overview");
  const [sidebarOpen,setSidebarOpen]=useState(false);
  const [shipments,setShipments]=useState<Shipment[]>([]);
  const [apiError,setApiError]=useState<string|null>(null);
  const [loading,setLoading]=useState<boolean>(true);
  const [search,setSearch]=useState("");
  const [toastMsg,setToastMsg]=useState<string|null>(null);
  const [trackTarget,setTrackTarget]=useState<string>("");

  const toast=(m:string)=>{ setToastMsg(m); setTimeout(()=>setToastMsg(null),3400); };

  useEffect(()=>{
    let cancelled=false;
    setLoading(true);
    setApiError(null);
    fetch("/api/shipments").then(async r=>{
      const data=await r.json();
      if(!r.ok) throw new Error(data?.error || "Failed to load shipments from the server.");
      if(!Array.isArray(data)) throw new Error("Unexpected response from shipments API.");
      if(!cancelled){
        const mapped:Shipment[]=data.map((r:Record<string,unknown>)=>({
          id:"db-"+String(r.id), tracking:String(r.trackingId||""), shipper:String(r.shipper||""), receiver:String(r.receiver||""),
          origin:String(r.origin||""), destination:String(r.destination||""),
          status:(r.status as Shipment["status"])||"Pending", service:String(r.service||"Standard"),
          weight:(Number(r.weightKg)||0)+" kg", cost:Number(r.cost)||0, driver:String(r.driver||"— Unassigned"),
          eta:String(r.eta||"Awaiting pickup"), date:r.createdAt?new Date(String(r.createdAt)).toLocaleDateString():"Today",
          progress:r.status==="Delivered"?100:r.status==="Out for Delivery"?90:r.status==="In Transit"?50:8,
          hub:String(r.origin||"").split(",")[0]?String(r.origin).split(",")[0]+" Hub":"Unassigned",
          priority:(r.service==="Express"?"Express":r.service==="Priority"?"Priority":"Standard"),
          senderName:r.senderName?String(r.senderName):undefined, senderPhone:r.senderPhone?String(r.senderPhone):undefined, senderEmail:r.senderEmail?String(r.senderEmail):undefined,
          senderAddress:r.senderAddress?String(r.senderAddress):undefined, senderCity:r.senderCity?String(r.senderCity):undefined, senderPin:r.senderPin?String(r.senderPin):undefined,
          receiverName:r.receiverName?String(r.receiverName):undefined, receiverPhone:r.receiverPhone?String(r.receiverPhone):undefined, receiverEmail:r.receiverEmail?String(r.receiverEmail):undefined,
          receiverAddress:r.receiverAddress?String(r.receiverAddress):undefined, receiverCity:r.receiverCity?String(r.receiverCity):undefined, receiverPin:r.receiverPin?String(r.receiverPin):undefined,
          description:r.description?String(r.description):undefined, actualWeight:r.actualWeight?Number(r.actualWeight):undefined,
          lengthCm:r.lengthCm?Number(r.lengthCm):undefined, widthCm:r.widthCm?Number(r.widthCm):undefined, heightCm:r.heightCm?Number(r.heightCm):undefined,
          numPackages:r.numPackages?Number(r.numPackages):undefined, volumetricWeight:r.volumetricWeight?Number(r.volumetricWeight):undefined,
          chargeableWeight:r.chargeableWeight?Number(r.chargeableWeight):undefined, pickupDate:r.pickupDate?String(r.pickupDate):undefined,
          pickupWindow:r.pickupWindow?String(r.pickupWindow):undefined,
        }));
        setShipments(mapped);
      }
    }).catch((err:Error)=>{
      if(!cancelled) setApiError(err.message||"Backend API is unavailable. Please check your database connection.");
    }).finally(()=>{
      if(!cancelled) setLoading(false);
    });
    return ()=>{ cancelled=true; };
  },[]);

  const onSearchSubmit=()=>{ if(search.trim()){ setView("shipments"); } };

  return (
    <div className="flex min-h-screen bg-[#F8F3E9]">
      <Sidebar view={view} setView={setView} open={sidebarOpen} setOpen={setSidebarOpen}/>
      <div className="flex-1 min-w-0 flex flex-col">
        <Topbar view={view} setView={setView} setOpen={setSidebarOpen} search={search} setSearch={setSearch} onSearchSubmit={onSearchSubmit}/>
        <main className="flex-1 p-4 sm:p-6 lg:p-7 max-w-[1440px] w-full mx-auto">
          {apiError && (
            <div className="mb-5 bg-[#FBE8EA] border border-[#A4232E]/30 text-[#A4232E] rounded-2xl px-4 py-3 flex items-center gap-3 text-[13px]">
              <AlertCircle size={18} className="shrink-0"/>
              <span className="flex-1"><strong>Backend Notice:</strong> {apiError}</span>
              <button onClick={()=>setApiError(null)} className="hover:opacity-75"><X size={15}/></button>
            </div>
          )}
          {loading && shipments.length===0 && (
            <div className="mb-4 text-[12px] text-[#81736D]">Loading shipments from database…</div>
          )}
          {view==="overview" && <Overview shipments={shipments} setView={setView}/>}
          {view==="shipments" && <ShipmentsView shipments={shipments} setView={setView} toast={toast} onTrack={(t)=>{setTrackTarget(t);setView("tracking");}}/>}
          {view==="book" && <BookView onBook={(s)=>setShipments(prev=>[s,...prev])} toast={toast} setView={setView} onTrack={(t)=>{setTrackTarget(t);setView("tracking");}}/>}
          {view==="bulk" && <BulkView onImport={(count)=>{ toast(`Imported ${count} shipment${count===1?"":"s"} from uploaded file.`); }} toast={toast}/>}
          {view==="dispatch" && <DispatchView shipments={shipments} toast={toast}/>}
          {view==="autopilot" && <SmartDispatchAutopilot shipments={shipments} toast={toast} onAssign={(tracking,driver)=>setShipments(prev=>prev.map(s=>s.tracking===tracking?{...s,driver,status:"In Transit" as const,progress:22}:s))}/>}
          {view==="tracking" && <TrackingView shipments={shipments} toast={toast} initialTracking={trackTarget}/>}
          {view==="trustproof" && <TrustProof shipments={shipments} toast={toast} initialTracking={trackTarget}/>}
          {view==="portal" && <DriverPortal shipments={shipments} toast={toast} setView={setView}/>}
          {view==="drivers" && <DriversView toast={toast}/>}
          {view==="hubs" && <HubsView toast={toast} shipments={shipments}/>}
          {view==="intelligence" && <IntelligenceView toast={toast}/>}
          {view==="readiness" && <ReadinessEngine shipments={shipments} toast={toast} onTrack={(t)=>{setTrackTarget(t);setView("tracking");}}/>}
          {view==="exceptions" && <ExceptionsView toast={toast}/>}
          {view==="reports" && <ReportsView toast={toast}/>}
          {view==="settings" && <SettingsView toast={toast}/>}
          <footer className="mt-10 pt-5 border-t border-[#E8DED0] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#81736D] font-medium">
            <span>© 2026 ShipSmart 360 · Intelligent Logistics Management Platform</span>
            <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-[#256B45]"/> All systems operational · v4.2.1</span>
          </footer>
        </main>
      </div>
      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-[60] bg-[#49131F] border border-[#B8757D]/45 text-[#F8F3E9] rounded-2xl shadow-[0_14px_34px_rgba(48,36,33,0.28)] px-4 py-3.5 flex items-center gap-3 max-w-sm anim-in">
          <CheckCircle2 size={18} className="text-[#9CD6B5] shrink-0"/>
          <span className="text-[13px] font-medium leading-snug">{toastMsg}</span>
          <button onClick={()=>setToastMsg(null)} className="text-[#E6C5C9] hover:text-[#FFFDF8] shrink-0"><X size={15}/></button>
        </div>
      )}
    </div>
  );
}
