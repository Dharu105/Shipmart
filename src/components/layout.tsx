"use client";
import { LayoutDashboard, Package, PlusCircle, Upload, Truck, MapPin, Users, Building2, Brain, AlertTriangle, BarChart3, Settings, Search, Bell, ChevronDown, Ship, Menu, X, Zap, FileText, Clock, CheckCircle2, Sparkles, ShieldCheck, Smartphone, Gauge } from "lucide-react";
import { useState, useEffect, useRef, useCallback, type RefObject } from "react";
import { notificationsList } from "@/lib/data";

export type View = "overview"|"shipments"|"book"|"bulk"|"dispatch"|"autopilot"|"tracking"|"trustproof"|"portal"|"drivers"|"hubs"|"intelligence"|"readiness"|"exceptions"|"reports"|"settings";

const USER_PROFILE = {
  initials: "AR",
  name: "Ava Reynolds",
  role: "Operations Manager",
  email: "ops@shipsmart360.com",
};

function useDismissMenu(open: boolean, ref: RefObject<HTMLDivElement | null>, onClose: () => void) {
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, ref, onClose]);
}

function ProfileMenu({
  view,
  onNavigate,
  className,
}: {
  view: View;
  onNavigate: (v: View) => void;
  className: string;
}) {
  const items: { id: View; label: string; icon: any }[] = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "dispatch", label: "Dispatch Management", icon: Truck },
    { id: "reports", label: "Reports & Analytics", icon: BarChart3 },
    { id: "settings", label: "Settings", icon: Settings },
  ];

  return (
    <div
      role="menu"
      aria-label="User profile menu"
      className={`absolute bg-[#FFFDF8] text-[#302421] rounded-2xl shadow-[0_18px_40px_rgba(73,19,31,0.16)] border border-[#E8DED0] overflow-hidden anim-in z-50 ${className}`}
    >
      <div className="px-4 py-3 border-b border-[#E8DED0] bg-[#F8F3E9]/60 flex items-center gap-3">
        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#641E2B] to-[#49131F] text-[#F8F3E9] flex items-center justify-center text-[12px] font-bold shrink-0 border border-[#B8757D]/30">
          {USER_PROFILE.initials}
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[13px] font-bold text-[#302421] truncate">{USER_PROFILE.name}</div>
          <div className="text-[11px] font-semibold text-[#641E2B] truncate">{USER_PROFILE.role}</div>
          <div className="text-[10px] text-[#81736D] truncate">{USER_PROFILE.email}</div>
        </div>
      </div>
      <div className="p-1.5 space-y-0.5">
        {items.map((item, idx) => {
          const Icon = item.icon;
          const active = view === item.id;
          return (
            <div key={item.id}>
              {idx === items.length - 1 && <div className="my-1 border-t border-[#E8DED0]/80"/>}
              <button
                type="button"
                role="menuitem"
                onClick={() => onNavigate(item.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[12px] font-semibold transition-colors text-left cursor-pointer ${
                  active
                    ? "bg-[#F4E7E9] text-[#49131F]"
                    : "text-[#302421] hover:bg-[#F8F3E9] hover:text-[#49131F]"
                }`}
              >
                <Icon size={15} className={active ? "text-[#641E2B]" : "text-[#81736D]"}/>
                <span className="flex-1 truncate">{item.label}</span>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export const NAV: {id:View;label:string;icon:any;badge?:string}[] = [
  {id:"overview",label:"Overview",icon:LayoutDashboard},
  {id:"shipments",label:"Shipments",icon:Package},
  {id:"book",label:"Book Shipment",icon:PlusCircle},
  {id:"bulk",label:"Bulk Upload",icon:Upload},
  {id:"dispatch",label:"Dispatch Management",icon:Truck},
  {id:"autopilot",label:"Smart Dispatch Autopilot",icon:Sparkles,badge:"AI"},
  {id:"tracking",label:"Live Tracking",icon:MapPin,badge:"LIVE"},
  {id:"trustproof",label:"TrustProof",icon:ShieldCheck,badge:"NEW"},
  {id:"portal",label:"Driver Portal",icon:Smartphone,badge:"NEW"},
  {id:"drivers",label:"Driver Management",icon:Users},
  {id:"hubs",label:"Hub Operations",icon:Building2},
  {id:"intelligence",label:"Delivery Intelligence",icon:Brain},
  {id:"readiness",label:"Delivery Intelligence Engine",icon:Gauge,badge:"AI"},
  {id:"exceptions",label:"Exceptions & Returns",icon:AlertTriangle},
  {id:"reports",label:"Reports & Analytics",icon:BarChart3},
  {id:"settings",label:"Settings",icon:Settings},
];

export function Sidebar({view,setView,open,setOpen}:{view:View;setView:(v:View)=>void;open:boolean;setOpen:(b:boolean)=>void}){
  const [showProfile,setShowProfile]=useState(false);
  const profileRef=useRef<HTMLDivElement>(null);
  const closeProfile=useCallback(()=>setShowProfile(false),[]);
  useDismissMenu(showProfile,profileRef,closeProfile);

  return (
    <>
      {open && <div className="fixed inset-0 bg-[#302421]/50 backdrop-blur-[2px] z-30 lg:hidden" onClick={()=>setOpen(false)}/>}
      <aside className={`fixed lg:sticky top-0 z-40 h-screen w-[256px] shrink-0 bg-gradient-to-b from-[#49131F] via-[#43111C] to-[#360C15] text-[#F8F3E9] flex flex-col border-r border-[#B8757D]/20 shadow-[4px_0_24px_rgba(48,36,33,0.14)] transition-transform duration-300 ${open?"translate-x-0":"-translate-x-full lg:translate-x-0"}`}>
        <div className="px-5 pt-5 pb-4 flex items-center gap-3 border-b border-[#B8757D]/20">
          <div className="w-10 h-10 rounded-xl bg-[#641E2B] border border-[#B8757D]/45 text-[#F8F3E9] flex items-center justify-center shadow-lg shadow-[#26070E]/40">
            <Ship size={21}/>
          </div>
          <div className="flex-1 min-w-0">
            <div className="font-display font-bold text-[18px] leading-none tracking-tight text-[#FFFDF8]">
              ShipSmart <span className="text-[#D9A1A8]">360</span>
            </div>
            <div className="text-[10px] text-[#E6D6D0]/75 font-medium mt-1 truncate">Intelligent Logistics Platform</div>
          </div>
          <button className="lg:hidden text-[#E6D6D0] hover:text-[#FFFDF8] p-1 rounded-lg" onClick={()=>setOpen(false)}><X size={18}/></button>
        </div>

        <div className="px-5 pt-4 pb-2 text-[10px] font-bold uppercase tracking-[0.16em] text-[#D9A1A8]/80">Main Menu</div>
        <nav className="flex-1 overflow-y-auto px-3 space-y-1 pb-4">
          {NAV.map(n=>{
            const active = view===n.id;
            const Icon = n.icon;
            return (
              <button
                key={n.id}
                onClick={()=>{setView(n.id);setOpen(false);}}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13px] transition-all duration-200 text-left group ${
                  active
                    ? "bg-[#B8757D]/28 text-[#FFFDF8] font-semibold border border-[#B8757D]/55 shadow-[0_4px_14px_rgba(26,5,10,0.28)]"
                    : "text-[#F8F3E9]/82 font-medium border border-transparent hover:bg-[#641E2B]/65 hover:text-[#FFFDF8]"
                }`}
              >
                <Icon size={17} className={`shrink-0 transition-colors ${active ? "text-[#F8F3E9]" : "text-[#E6C5C9]/85 group-hover:text-[#F8F3E9]"}`}/>
                <span className="flex-1 truncate">{n.label}</span>
                {n.badge && (
                  <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-md tracking-wide ${
                    n.badge==="LIVE"
                      ? "bg-[#A4232E] text-[#FFFDF8] border border-[#F2A6AD]/30 flex items-center gap-1"
                      : active
                      ? "bg-[#49131F]/70 text-[#F8F3E9] border border-[#B8757D]/40"
                      : "bg-[#641E2B]/80 text-[#F8F3E9]/90 border border-[#B8757D]/20"
                  }`}>
                    {n.badge==="LIVE" && <span className="w-1.5 h-1.5 rounded-full bg-[#FFFDF8] pulse-dot"/>}
                    {n.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#B8757D]/20">
          <div className="bg-[#641E2B]/70 border border-[#B8757D]/30 rounded-2xl p-3.5">
            <div className="flex items-center gap-2 text-[12px] font-semibold text-[#FFFDF8]">
              <Zap size={14} className="text-[#E6B89C]"/> Fleet Status
            </div>
            <div className="mt-2.5 space-y-1.5 text-[11px] text-[#F8F3E9]/80">
              <div className="flex justify-between"><span>Active vehicles</span><span className="font-bold text-[#FFFDF8]">0 / 0</span></div>
              <div className="h-1.5 bg-[#360C15]/70 rounded-full overflow-hidden"><div className="h-full w-0 bg-[#B8757D] rounded-full"/></div>
              <div className="flex justify-between"><span>On-time today</span><span className="font-bold text-[#9CD6B5]">—</span></div>
            </div>
          </div>
          <div ref={profileRef} className="relative mt-4">
            <button
              type="button"
              onClick={()=>setShowProfile(v=>!v)}
              aria-haspopup="menu"
              aria-expanded={showProfile}
              aria-label="User profile menu"
              className="w-full flex items-center gap-3 px-1 text-left cursor-pointer"
            >
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#B8757D] to-[#641E2B] border border-[#F8F3E9]/30 flex items-center justify-center text-[12px] font-bold text-[#FFFDF8] shrink-0">AR</div>
              <div className="flex-1 min-w-0">
                <div className="text-[13px] font-semibold text-[#FFFDF8] truncate">Ava Reynolds</div>
                <div className="text-[11px] text-[#E6D6D0]/70 truncate">Operations Manager</div>
              </div>
              <ChevronDown size={14} className="text-[#E6D6D0]/70 shrink-0"/>
            </button>
            {showProfile && (
              <ProfileMenu
                view={view}
                onNavigate={(v)=>{setView(v);setShowProfile(false);setOpen(false);}}
                className="left-0 right-0 bottom-full mb-2"
              />
            )}
          </div>
        </div>
      </aside>
    </>
  );
}

export function Topbar({view,setView,setOpen,search,setSearch,onSearchSubmit}:{view:View;setView:(v:View)=>void;setOpen:(b:boolean)=>void;search:string;setSearch:(s:string)=>void;onSearchSubmit:()=>void}){
  const [showNotif,setShowNotif]=useState(false);
  const [showProfile,setShowProfile]=useState(false);
  const [notifs,setNotifs]=useState(notificationsList);
  const profileRef=useRef<HTMLDivElement>(null);
  const closeProfile=useCallback(()=>setShowProfile(false),[]);
  useDismissMenu(showProfile,profileRef,closeProfile);
  const unread = notifs.filter(n=>!n.read).length;
  const titles:Record<View,string>={overview:"Overview",shipments:"Shipments",book:"Book Shipment",bulk:"Bulk Upload",dispatch:"Dispatch Management",autopilot:"Smart Dispatch Autopilot",tracking:"Live Tracking",trustproof:"TrustProof Passport",portal:"Driver Portal",drivers:"Driver Management",hubs:"Hub Operations",intelligence:"Delivery Intelligence",readiness:"Delivery Intelligence Engine",exceptions:"Exceptions & Returns",reports:"Reports & Analytics",settings:"Settings"};
  return (
    <header className="sticky top-0 z-20 bg-[#FFFDF8]/92 backdrop-blur-md border-b border-[#E8DED0] px-4 sm:px-6 py-3 flex items-center gap-3">
      <button className="lg:hidden p-2 rounded-xl hover:bg-[#F3ECE0] text-[#49131F]" onClick={()=>setOpen(true)}><Menu size={20}/></button>
      <div className="hidden sm:block">
        <div className="font-display text-[17px] font-bold text-[#302421] leading-none">{titles[view]}</div>
        <div className="text-[11px] text-[#81736D] font-medium mt-1">{new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })} · All systems operational</div>
      </div>
      <div className="flex-1 max-w-md mx-auto relative">
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#81736D]"/>
        <input
          value={search}
          onChange={e=>setSearch(e.target.value)}
          onKeyDown={e=>e.key==="Enter"&&onSearchSubmit()}
          placeholder="Search tracking ID, shipper, city…"
          className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#F8F3E9] border border-[#E8DED0] focus:bg-[#FFFFFF] focus:border-[#641E2B] focus:ring-2 focus:ring-[#641E2B]/15 text-[13px] font-medium text-[#302421] placeholder:text-[#81736D]/75 transition-all"
        />
        {search && <button onClick={onSearchSubmit} className="absolute right-2 top-1/2 -translate-y-1/2 text-[11px] font-semibold bg-[#49131F] hover:bg-[#641E2B] text-[#F8F3E9] px-2.5 py-1 rounded-lg transition">Search</button>}
      </div>
      <button onClick={()=>setView("book")} className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#49131F] hover:bg-[#641E2B] text-[#F8F3E9] text-[12px] font-semibold shadow-sm transition-all cursor-pointer"><PlusCircle size={15}/> New Shipment</button>
      <div className="relative">
        <button onClick={()=>setShowNotif(!showNotif)} className="relative p-2.5 rounded-xl hover:bg-[#F3ECE0] transition-colors cursor-pointer">
          <Bell size={19} className="text-[#49131F]"/>
          {unread>0 && <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-[#641E2B] text-[#FFFDF8] text-[9px] font-bold flex items-center justify-center">{unread}</span>}
        </button>
        {showNotif && (
          <div className="absolute right-0 top-full mt-2 w-[340px] max-w-[90vw] bg-[#FFFDF8] rounded-2xl shadow-[0_18px_40px_rgba(73,19,31,0.16)] border border-[#E8DED0] overflow-hidden anim-in z-50">
            <div className="px-4 py-3 border-b border-[#E8DED0] flex justify-between items-center bg-[#F8F3E9]/60">
              <span className="font-display font-bold text-[14px] text-[#302421]">Notifications</span>
              <button onClick={()=>setNotifs(notifs.map(n=>({...n,read:true})))} className="text-[11px] font-bold text-[#641E2B] hover:text-[#49131F]">Mark all read</button>
            </div>
            <div className="max-h-[320px] overflow-y-auto">
              {notifs.length === 0 ? (
                <div className="px-4 py-8 text-center text-[12px] text-[#81736D]">No notifications yet.</div>
              ) : notifs.map(n=>(
                <div key={n.id} className={`px-4 py-3 border-b border-[#E8DED0]/60 flex gap-3 ${!n.read?"bg-[#F6ECEE]/60":""}`}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                    n.type==="success"?"bg-[#E7F3EC] text-[#256B45]"
                    :n.type==="warning"?"bg-[#FBF0DD] text-[#A46214]"
                    :n.type==="error"?"bg-[#FBE8EA] text-[#A4232E]"
                    :"bg-[#F4E7E9] text-[#641E2B]"
                  }`}>
                    {n.type==="success"?<CheckCircle2 size={15}/>:n.type==="warning"?<Clock size={15}/>:n.type==="error"?<AlertTriangle size={15}/>:<FileText size={15}/>}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-[12px] font-bold text-[#302421]">{n.title}</div>
                    <div className="text-[11px] text-[#81736D] leading-snug mt-0.5">{n.body}</div>
                  </div>
                  <span className="text-[10px] text-[#81736D] font-semibold shrink-0">{n.time}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
      <div ref={profileRef} className="relative shrink-0">
        <button
          type="button"
          onClick={()=>{setShowNotif(false);setShowProfile(v=>!v);}}
          aria-haspopup="menu"
          aria-expanded={showProfile}
          aria-label="User profile menu"
          className="w-9 h-9 rounded-full bg-gradient-to-br from-[#641E2B] to-[#49131F] text-[#F8F3E9] flex items-center justify-center text-[12px] font-bold shrink-0 cursor-pointer border border-[#B8757D]/30 shadow-sm"
        >
          AR
        </button>
        {showProfile && (
          <ProfileMenu
            view={view}
            onNavigate={(v)=>{setView(v);setShowProfile(false);}}
            className="right-0 top-full mt-2 w-[264px] max-w-[90vw]"
          />
        )}
      </div>
    </header>
  );
}
