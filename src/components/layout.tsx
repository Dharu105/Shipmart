"use client";
import { LayoutDashboard, Package, PlusCircle, Upload, Truck, MapPin, Users, Building2, Brain, AlertTriangle, BarChart3, Settings, Search, Bell, ChevronDown, Ship, Menu, X, Zap, FileText, Clock, CheckCircle2, Sparkles, ShieldCheck, Smartphone, Gauge, LogOut, type LucideIcon } from "lucide-react";
import { useState, useEffect, useRef, useCallback, type RefObject } from "react";
import { api, useApi } from "@/lib/api-client";
import { signOut } from "@/lib/auth-client";
import { ROLE_LABEL, initials, timeAgo, type Role } from "@/lib/data";
import type { Driver, Notification, ShipmentList } from "@/lib/types";
import { useApp, type View } from "./app-context";

export type { View };

export const NAV: {id:View;label:string;icon:LucideIcon;badge?:string}[] = [
  {id:"overview",label:"Overview",icon:LayoutDashboard},
  {id:"shipments",label:"Shipments",icon:Package},
  {id:"book",label:"Book Shipment",icon:PlusCircle},
  {id:"bulk",label:"Bulk Upload",icon:Upload},
  {id:"dispatch",label:"Dispatch Management",icon:Truck},
  {id:"autopilot",label:"Smart Dispatch Autopilot",icon:Sparkles},
  {id:"tracking",label:"Live Tracking",icon:MapPin},
  {id:"trustproof",label:"TrustProof",icon:ShieldCheck},
  {id:"portal",label:"Driver Portal",icon:Smartphone},
  {id:"drivers",label:"Driver Management",icon:Users},
  {id:"hubs",label:"Hub Operations",icon:Building2},
  {id:"intelligence",label:"Delivery Intelligence",icon:Brain},
  {id:"readiness",label:"Delivery Readiness",icon:Gauge},
  {id:"exceptions",label:"Exceptions & Returns",icon:AlertTriangle},
  {id:"reports",label:"Reports & Analytics",icon:BarChart3},
  {id:"settings",label:"Settings",icon:Settings},
];

export const viewsFor = (role: Role): View[] => role === "driver" ? ["portal","settings"] : NAV.map(n=>n.id);

function useDismissMenu(open: boolean, ref: RefObject<HTMLDivElement | null>, onClose: () => void) {
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, ref, onClose]);
}

function ProfileMenu({view,onNavigate,className}:{view:View;onNavigate:(v:View)=>void;className:string}) {
  const { me } = useApp();
  const allowed = viewsFor(me.role);
  const items = NAV.filter(n=>["overview","portal","reports","settings"].includes(n.id) && allowed.includes(n.id));

  return (
    <div role="menu" aria-label="User profile menu" className={`absolute bg-[#FFFDF8] text-[#302421] rounded-2xl shadow-[0_18px_40px_rgba(73,19,31,0.16)] border border-[#E8DED0] overflow-hidden anim-in z-50 ${className}`}>
      <div className="px-4 py-3 border-b border-[#E8DED0] bg-[#F8F3E9]/60 flex items-center gap-3">
        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#641E2B] to-[#49131F] text-[#F8F3E9] flex items-center justify-center text-[12px] font-bold shrink-0 border border-[#B8757D]/30">{initials(me.user.name)}</div>
        <div className="min-w-0 flex-1">
          <div className="text-[13px] font-bold text-[#302421] truncate">{me.user.name}</div>
          <div className="text-[11px] font-semibold text-[#641E2B] truncate">{ROLE_LABEL[me.role]}</div>
          <div className="text-[10px] text-[#81736D] truncate">{me.user.email}</div>
        </div>
      </div>
      <div className="p-1.5 space-y-0.5">
        {items.map((item) => {
          const Icon = item.icon;
          const active = view === item.id;
          return (
            <button key={item.id} type="button" role="menuitem" onClick={() => onNavigate(item.id)}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[12px] font-semibold transition-colors text-left cursor-pointer ${active ? "bg-[#F4E7E9] text-[#49131F]" : "text-[#302421] hover:bg-[#F8F3E9] hover:text-[#49131F]"}`}>
              <Icon size={15} className={active ? "text-[#641E2B]" : "text-[#81736D]"}/>
              <span className="flex-1 truncate">{item.label}</span>
            </button>
          );
        })}
        <div className="my-1 border-t border-[#E8DED0]/80"/>
        <button type="button" role="menuitem" onClick={signOut} className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[12px] font-semibold text-left cursor-pointer text-[#A4232E] hover:bg-[#FBE8EA]">
          <LogOut size={15}/> Sign out
        </button>
      </div>
    </div>
  );
}

function FleetStatus({ view }: { view: View }) {
  const { data: drivers, reload: reloadDrivers } = useApi<Driver[]>("/api/drivers", { refreshMs: 60_000 });
  const { data: parcels, reload: reloadParcels } = useApi<ShipmentList>("/api/shipments?pageSize=1", { refreshMs: 60_000 });
  // Moving between screens usually follows a change, so refresh then too.
  useEffect(() => { reloadDrivers(); reloadParcels(); }, [view, reloadDrivers, reloadParcels]);
  const total = drivers?.length ?? 0;
  const busy = drivers?.filter(d=>d.status==="On Delivery").length ?? 0;
  return (
    <div className="bg-[#641E2B]/70 border border-[#B8757D]/30 rounded-2xl p-3.5">
      <div className="flex items-center gap-2 text-[12px] font-semibold text-[#FFFDF8]"><Zap size={14} className="text-[#E6B89C]"/> Fleet Status</div>
      <div className="mt-2.5 space-y-1.5 text-[11px] text-[#F8F3E9]/80">
        <div className="flex justify-between"><span>Drivers on delivery</span><span className="font-bold text-[#FFFDF8]">{drivers ? `${busy} / ${total}` : "…"}</span></div>
        <div className="h-1.5 bg-[#360C15]/70 rounded-full overflow-hidden"><div className="h-full bg-[#B8757D] rounded-full transition-all" style={{width: total ? `${(busy/total)*100}%` : 0}}/></div>
        <div className="flex justify-between"><span>Parcels out for delivery</span><span className="font-bold text-[#9CD6B5]">{parcels ? parcels.counts["Out for Delivery"] ?? 0 : "…"}</span></div>
      </div>
    </div>
  );
}

export function Sidebar({view,open,setOpen}:{view:View;open:boolean;setOpen:(b:boolean)=>void}){
  const { me, go } = useApp();
  const [showProfile,setShowProfile]=useState(false);
  const profileRef=useRef<HTMLDivElement>(null);
  const closeProfile=useCallback(()=>setShowProfile(false),[]);
  useDismissMenu(showProfile,profileRef,closeProfile);
  const allowed = viewsFor(me.role);

  return (
    <>
      {open && <div className="fixed inset-0 bg-[#302421]/50 backdrop-blur-[2px] z-30 lg:hidden" onClick={()=>setOpen(false)}/>}
      <aside className={`fixed lg:sticky top-0 z-40 h-screen w-[256px] shrink-0 bg-gradient-to-b from-[#49131F] via-[#43111C] to-[#360C15] text-[#F8F3E9] flex flex-col border-r border-[#B8757D]/20 transition-transform duration-300 ${open?"translate-x-0 shadow-[4px_0_24px_rgba(48,36,33,0.14)]":"-translate-x-full lg:translate-x-0 lg:shadow-[4px_0_24px_rgba(48,36,33,0.14)]"}`}>
        <div className="px-5 pt-5 pb-4 flex items-center gap-3 border-b border-[#B8757D]/20">
          <div className="w-10 h-10 rounded-xl bg-[#641E2B] border border-[#B8757D]/45 text-[#F8F3E9] flex items-center justify-center shadow-lg shadow-[#26070E]/40"><Ship size={21}/></div>
          <div className="flex-1 min-w-0">
            <div className="font-display font-bold text-[18px] leading-none tracking-tight text-[#FFFDF8]">ShipSmart <span className="text-[#D9A1A8]">360</span></div>
            <div className="text-[10px] text-[#E6D6D0]/75 font-medium mt-1 truncate">{me.company.name}</div>
          </div>
          <button aria-label="Close menu" className="lg:hidden text-[#E6D6D0] hover:text-[#FFFDF8] p-1 rounded-lg" onClick={()=>setOpen(false)}><X size={18}/></button>
        </div>

        <div className="px-5 pt-4 pb-2 text-[10px] font-bold uppercase tracking-[0.16em] text-[#D9A1A8]/80">Main Menu</div>
        <nav className="flex-1 overflow-y-auto px-3 space-y-1 pb-4">
          {NAV.filter(n=>allowed.includes(n.id)).map(n=>{
            const active = view===n.id;
            const Icon = n.icon;
            return (
              <button key={n.id} onClick={()=>{go(n.id);setOpen(false);}}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13px] transition-all duration-200 text-left group cursor-pointer ${active ? "bg-[#B8757D]/28 text-[#FFFDF8] font-semibold border border-[#B8757D]/55 shadow-[0_4px_14px_rgba(26,5,10,0.28)]" : "text-[#F8F3E9]/82 font-medium border border-transparent hover:bg-[#641E2B]/65 hover:text-[#FFFDF8]"}`}>
                <Icon size={17} className={`shrink-0 transition-colors ${active ? "text-[#F8F3E9]" : "text-[#E6C5C9]/85 group-hover:text-[#F8F3E9]"}`}/>
                <span className="flex-1 truncate">{n.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#B8757D]/20">
          {me.role!=="driver" && <FleetStatus view={view}/>}
          <div ref={profileRef} className="relative mt-4">
            <button type="button" onClick={()=>setShowProfile(v=>!v)} aria-haspopup="menu" aria-expanded={showProfile} aria-label="User profile menu" className="w-full flex items-center gap-3 px-1 text-left cursor-pointer">
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#B8757D] to-[#641E2B] border border-[#F8F3E9]/30 flex items-center justify-center text-[12px] font-bold text-[#FFFDF8] shrink-0">{initials(me.user.name)}</div>
              <div className="flex-1 min-w-0">
                <div className="text-[13px] font-semibold text-[#FFFDF8] truncate">{me.user.name}</div>
                <div className="text-[11px] text-[#E6D6D0]/70 truncate">{ROLE_LABEL[me.role]}</div>
              </div>
              <ChevronDown size={14} className="text-[#E6D6D0]/70 shrink-0"/>
            </button>
            {showProfile && <ProfileMenu view={view} onNavigate={(v)=>{go(v);setShowProfile(false);setOpen(false);}} className="left-0 right-0 bottom-full mb-2"/>}
          </div>
        </div>
      </aside>
    </>
  );
}

function Notifications() {
  const { go } = useApp();
  const [open,setOpen]=useState(false);
  const ref=useRef<HTMLDivElement>(null);
  const close=useCallback(()=>setOpen(false),[]);
  useDismissMenu(open,ref,close);
  const { data, reload } = useApi<Notification[]>("/api/notifications", { refreshMs: 45_000 });
  const unread = data?.filter(n=>!n.read).length ?? 0;
  const markRead = () => api("/api/notifications", { method: "POST" }).then(reload, () => {});

  return (
    <div ref={ref} className="relative">
      <button aria-label={`Notifications, ${unread} unread`} onClick={()=>{ setOpen(!open); if(!open) reload(); }} className="relative p-2.5 rounded-xl hover:bg-[#F3ECE0] transition-colors cursor-pointer">
        <Bell size={19} className="text-[#49131F]"/>
        {unread>0 && <span className="absolute top-1.5 right-1.5 min-w-4 h-4 px-1 rounded-full bg-[#641E2B] text-[#FFFDF8] text-[9px] font-bold flex items-center justify-center">{unread>9?"9+":unread}</span>}
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-2 w-[340px] max-w-[90vw] bg-[#FFFDF8] rounded-2xl shadow-[0_18px_40px_rgba(73,19,31,0.16)] border border-[#E8DED0] overflow-hidden anim-in z-50">
          <div className="px-4 py-3 border-b border-[#E8DED0] flex justify-between items-center bg-[#F8F3E9]/60">
            <span className="font-display font-bold text-[14px] text-[#302421]">Notifications</span>
            {unread>0 && <button onClick={markRead} className="text-[11px] font-bold text-[#641E2B] hover:text-[#49131F] cursor-pointer">Mark all read</button>}
          </div>
          <div className="max-h-[320px] overflow-y-auto">
            {!data?.length ? <div className="px-4 py-8 text-center text-[12px] text-[#81736D]">No notifications yet.</div> : data.map(n=>(
              <button key={n.id} disabled={!n.trackingId} onClick={()=>{ setOpen(false); go("tracking", n.trackingId!); }} className={`w-full text-left px-4 py-3 border-b border-[#E8DED0]/60 flex gap-3 enabled:cursor-pointer enabled:hover:bg-[#F8F3E9] ${!n.read?"bg-[#F6ECEE]/60":""}`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${n.type==="success"?"bg-[#E7F3EC] text-[#256B45]":n.type==="warning"?"bg-[#FBF0DD] text-[#A46214]":n.type==="error"?"bg-[#FBE8EA] text-[#A4232E]":"bg-[#F4E7E9] text-[#641E2B]"}`}>
                  {n.type==="success"?<CheckCircle2 size={15}/>:n.type==="warning"?<Clock size={15}/>:n.type==="error"?<AlertTriangle size={15}/>:<FileText size={15}/>}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[12px] font-bold text-[#302421]">{n.title}</div>
                  <div className="text-[11px] text-[#81736D] leading-snug mt-0.5">{n.body}</div>
                </div>
                <span className="text-[10px] text-[#81736D] font-semibold shrink-0">{timeAgo(n.createdAt)}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function Topbar({view,setOpen}:{view:View;setOpen:(b:boolean)=>void}){
  const { me, go } = useApp();
  const [search,setSearch]=useState("");
  const [showProfile,setShowProfile]=useState(false);
  const profileRef=useRef<HTMLDivElement>(null);
  const closeProfile=useCallback(()=>setShowProfile(false),[]);
  useDismissMenu(showProfile,profileRef,closeProfile);
  const office = me.role!=="driver";
  const title = NAV.find(n=>n.id===view)?.label ?? "ShipSmart 360";
  const submit=()=>{ if(search.trim()){ go("shipments",search.trim()); setSearch(""); } };

  return (
    <header className="sticky top-0 z-20 bg-[#FFFDF8]/92 backdrop-blur-md border-b border-[#E8DED0] px-4 sm:px-6 py-3 flex items-center gap-3">
      <button aria-label="Open menu" className="lg:hidden p-2 rounded-xl hover:bg-[#F3ECE0] text-[#49131F]" onClick={()=>setOpen(true)}><Menu size={20}/></button>
      <div className="hidden sm:block">
        <div className="font-display text-[17px] font-bold text-[#302421] leading-none">{title}</div>
        <div className="text-[11px] text-[#81736D] font-medium mt-1" suppressHydrationWarning>{new Date().toLocaleDateString("en-IN", { weekday: "long", month: "long", day: "numeric", timeZone: "Asia/Kolkata" })}</div>
      </div>
      <div className="flex-1 max-w-md mx-auto relative">
        {office && (
          <>
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#81736D]"/>
            <input value={search} onChange={e=>setSearch(e.target.value)} onKeyDown={e=>e.key==="Enter"&&submit()} placeholder="Search tracking ID, name, city, phone…"
              className="w-full pl-10 pr-20 py-2.5 rounded-xl bg-[#F8F3E9] border border-[#E8DED0] focus:bg-[#FFFFFF] focus:border-[#641E2B] focus:ring-2 focus:ring-[#641E2B]/15 text-[13px] font-medium text-[#302421] placeholder:text-[#81736D]/75 transition-all"/>
            {search && <button onClick={submit} className="absolute right-2 top-1/2 -translate-y-1/2 text-[11px] font-semibold bg-[#49131F] hover:bg-[#641E2B] text-[#F8F3E9] px-2.5 py-1 rounded-lg transition cursor-pointer">Search</button>}
          </>
        )}
      </div>
      {office && <button onClick={()=>go("book")} className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#49131F] hover:bg-[#641E2B] text-[#F8F3E9] text-[12px] font-semibold shadow-sm transition-all cursor-pointer"><PlusCircle size={15}/> New Shipment</button>}
      {office && <Notifications/>}
      <div ref={profileRef} className="relative shrink-0">
        <button type="button" onClick={()=>setShowProfile(v=>!v)} aria-haspopup="menu" aria-expanded={showProfile} aria-label="User profile menu"
          className="w-9 h-9 rounded-full bg-gradient-to-br from-[#641E2B] to-[#49131F] text-[#F8F3E9] flex items-center justify-center text-[12px] font-bold shrink-0 cursor-pointer border border-[#B8757D]/30 shadow-sm">
          {initials(me.user.name)}
        </button>
        {showProfile && <ProfileMenu view={view} onNavigate={(v)=>{go(v);setShowProfile(false);}} className="right-0 top-full mt-2 w-[264px] max-w-[90vw]"/>}
      </div>
    </header>
  );
}
