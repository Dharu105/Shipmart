"use client";
import { Package, Truck, CheckCircle2, Clock, XCircle, Timer, TrendingUp, ArrowUpRight, ArrowDownRight, PlusCircle, Upload, MapPin, FileText, Bell, ChevronRight, Activity, AlertTriangle, Sparkles, ShieldCheck, Smartphone, Gauge } from "lucide-react";
import { WeeklyChart, DonutChart, AreaChart, Sparkline, HBar } from "./charts";
import { Card, Badge } from "./ui";
import { activities, notificationsList, type Shipment } from "@/lib/data";
import type { View } from "./layout";

export function Overview({shipments,setView}:{shipments:Shipment[];setView:(v:View)=>void}){
  const kpis = [
    {label:"Total Shipments",value:"12,847",delta:"+12.4%",up:true,icon:Package,color:"#641E2B",bg:"#F4E7E9",spark:[8,10,9,12,11,14,13,16]},
    {label:"Active Shipments",value:"1,284",delta:"+8.1%",up:true,icon:Truck,color:"#7B2838",bg:"#F6E9EC",spark:[5,7,6,8,9,8,10,11]},
    {label:"Delivered Shipments",value:"10,392",delta:"+15.2%",up:true,icon:CheckCircle2,color:"#256B45",bg:"#E7F3EC",spark:[9,11,10,13,12,15,14,17]},
    {label:"Pending Shipments",value:"847",delta:"-3.2%",up:false,icon:Clock,color:"#A46214",bg:"#FBF0DD",spark:[12,11,10,9,8,7,6,5]},
    {label:"Failed Deliveries",value:"324",delta:"-6.8%",up:false,icon:XCircle,color:"#A4232E",bg:"#FBE8EA",spark:[10,9,8,8,7,6,5,4]},
    {label:"On-Time Delivery Rate",value:"96.4%",delta:"+1.8%",up:true,icon:Timer,color:"#49131F",bg:"#EFE4E6",spark:[88,90,89,92,91,94,95,96]},
  ];
  return (
    <div className="anim-in">
      {/* Welcome Hero */}
      <div className="relative overflow-hidden bg-gradient-to-br from-[#49131F] via-[#591725] to-[#641E2B] border border-[#B8757D]/30 rounded-2xl p-6 sm:p-7 text-[#F8F3E9] flex flex-wrap items-center justify-between gap-4 mb-6 shadow-[0_12px_32px_rgba(73,19,31,0.18)]">
        <div className="absolute -right-12 -top-12 w-56 h-56 rounded-full bg-[#B8757D]/15 blur-2xl pointer-events-none"/>
        <div className="relative">
          <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#E6C5C9]">Operations Command · Welcome Back, Ava</div>
          <h1 className="font-display text-2xl sm:text-[30px] font-bold text-[#FFFDF8] mt-1.5 leading-tight">Network is running smoothly</h1>
          <p className="text-[13px] text-[#F8F3E9]/85 mt-1.5 font-medium">142 vehicles on the road · 6 regional hubs active · Next peak dispatch window 2:00–5:00 PM</p>
        </div>
        <div className="relative flex gap-2.5 flex-wrap">
          <button onClick={()=>setView("book")} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FFFDF8] text-[#49131F] text-[13px] font-bold hover:bg-[#F8F3E9] shadow-sm transition-all cursor-pointer"><PlusCircle size={16}/> Book Shipment</button>
          <button onClick={()=>setView("tracking")} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#641E2B]/70 border border-[#B8757D]/50 text-[#FFFDF8] text-[13px] font-semibold hover:bg-[#7A2736] transition-all cursor-pointer"><MapPin size={16}/> Live Map</button>
        </div>
      </div>

      {/* KPI summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3.5 mb-6">
        {kpis.map(k=>{
          const Icon=k.icon;
          return (
            <Card key={k.label} className="p-4 hover:-translate-y-0.5 hover:shadow-[0_10px_24px_rgba(73,19,31,0.09)] hover:border-[#B8757D]/55 transition-all duration-200 cursor-pointer group">
              <div className="flex items-start justify-between">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center border border-black/5" style={{background:k.bg,color:k.color}}><Icon size={17}/></div>
                <span className={`inline-flex items-center gap-0.5 text-[11px] font-bold ${k.up?"text-[#256B45]":"text-[#A4232E]"}`}>{k.up?<ArrowUpRight size={12}/>:<ArrowDownRight size={12}/>}{k.delta}</span>
              </div>
              <div className="font-display text-[24px] font-bold text-[#302421] mt-3 leading-none">{k.value}</div>
              <div className="text-[11px] font-semibold text-[#81736D] mt-1.5">{k.label}</div>
              <div className="mt-2.5 opacity-75 group-hover:opacity-100 transition-opacity"><Sparkline data={k.spark} color={k.color}/></div>
            </Card>
          );
        })}
      </div>

      {/* Charts row */}
      <div className="grid lg:grid-cols-3 gap-5 mb-6">
        <Card className="lg:col-span-2 p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <div><h3 className="font-display font-bold text-[17px] text-[#302421]">Weekly Shipment Trends</h3><p className="text-[12px] text-[#81736D] mt-0.5">Shipments vs delivered · Last 7 days</p></div>
            <span className="text-[11px] font-bold bg-[#E7F3EC] text-[#256B45] px-3 py-1 rounded-full flex items-center gap-1"><TrendingUp size={12}/> +18.2% WoW</span>
          </div>
          <WeeklyChart/>
        </Card>
        <Card className="p-5 sm:p-6">
          <h3 className="font-display font-bold text-[17px] text-[#302421]">Delivery Status Distribution</h3>
          <p className="text-[12px] text-[#81736D] mt-0.5 mb-4">All shipments · May 2026</p>
          <DonutChart/>
          <div className="mt-5 pt-4 border-t border-[#E8DED0] flex items-center justify-between text-[12px]"><span className="text-[#81736D] font-medium">Avg. delivery time</span><span className="font-bold text-[#302421]">1.8 days</span></div>
        </Card>
      </div>

      <div className="grid lg:grid-cols-3 gap-5 mb-6">
        <Card className="p-5 sm:p-6">
          <h3 className="font-display font-bold text-[17px] text-[#302421]">Shipment Performance</h3>
          <p className="text-[12px] text-[#81736D] mt-0.5 mb-3">Daily volume · Last 12 days</p>
          <AreaChart/>
          <div className="grid grid-cols-3 gap-2.5 mt-3 text-center">
            <div className="bg-[#F8F3E9] border border-[#E8DED0]/70 rounded-xl py-2.5"><div className="font-bold text-[14px] text-[#302421]">1,140</div><div className="text-[10px] text-[#81736D] font-semibold">Peak day</div></div>
            <div className="bg-[#F8F3E9] border border-[#E8DED0]/70 rounded-xl py-2.5"><div className="font-bold text-[14px] text-[#302421]">782</div><div className="text-[10px] text-[#81736D] font-semibold">Avg / day</div></div>
            <div className="bg-[#F8F3E9] border border-[#E8DED0]/70 rounded-xl py-2.5"><div className="font-bold text-[14px] text-[#256B45]">+24%</div><div className="text-[10px] text-[#81736D] font-semibold">Growth</div></div>
          </div>
        </Card>
        <Card className="p-5 sm:p-6">
          <h3 className="font-display font-bold text-[17px] text-[#302421]">Top Lanes by Volume</h3>
          <p className="text-[12px] text-[#81736D] mt-0.5 mb-4">Origin → Destination</p>
          <div className="space-y-3.5">
            <HBar label="Chicago → Dallas" value={1840} max={2000} color="#641E2B"/>
            <HBar label="LA → Phoenix" value={1520} max={2000} color="#256B45"/>
            <HBar label="NYC → Boston" value={1310} max={2000} color="#B8757D"/>
            <HBar label="Atlanta → Charlotte" value={980} max={2000} color="#A46214"/>
            <HBar label="Houston → Austin" value={860} max={2000} color="#49131F"/>
          </div>
          <button onClick={()=>setView("reports")} className="mt-5 text-[12px] font-bold text-[#641E2B] hover:text-[#49131F] flex items-center gap-1 hover:gap-2 transition-all cursor-pointer">View full analytics <ChevronRight size={14}/></button>
        </Card>
        <Card className="p-5 sm:p-6">
          <div className="flex items-center justify-between mb-3"><h3 className="font-display font-bold text-[17px] text-[#302421]">Notifications</h3><span className="text-[10px] font-bold bg-[#641E2B] text-[#FFFDF8] px-2.5 py-0.5 rounded-full">3 NEW</span></div>
          <div className="space-y-2.5">
            {notificationsList.slice(0,4).map(n=>(
              <div key={n.id} className="flex gap-3 p-2.5 rounded-xl hover:bg-[#F8F3E9] cursor-pointer transition-colors">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${n.type==="success"?"bg-[#E7F3EC] text-[#256B45]":n.type==="warning"?"bg-[#FBF0DD] text-[#A46214]":n.type==="error"?"bg-[#FBE8EA] text-[#A4232E]":"bg-[#F4E7E9] text-[#641E2B]"}`}>{n.type==="success"?<CheckCircle2 size={14}/>:n.type==="warning"?<AlertTriangle size={14}/>:n.type==="error"?<XCircle size={14}/>:<Bell size={14}/>}</div>
                <div className="min-w-0"><div className="text-[12px] font-bold text-[#302421] truncate">{n.title}</div><div className="text-[11px] text-[#81736D] truncate">{n.body}</div></div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Quick actions + activities + table */}
      <div className="grid lg:grid-cols-3 gap-5">
        <div className="space-y-5">
          <Card className="p-5 sm:p-6">
            <h3 className="font-display font-bold text-[17px] text-[#302421] mb-3.5">Quick Actions</h3>
            <div className="grid grid-cols-2 gap-2.5">
              {[{l:"Book Shipment",i:PlusCircle,v:"book" as View,c:"#641E2B"},{l:"Bulk Upload",i:Upload,v:"bulk" as View,c:"#7B2838"},{l:"Live Tracking",i:MapPin,v:"tracking" as View,c:"#256B45"},{l:"Dispatch",i:Truck,v:"dispatch" as View,c:"#A46214"},{l:"Reports",i:FileText,v:"reports" as View,c:"#49131F"},{l:"Exceptions",i:AlertTriangle,v:"exceptions" as View,c:"#A4232E"},{l:"Autopilot",i:Sparkles,v:"autopilot" as View,c:"#8C4A58"},{l:"TrustProof",i:ShieldCheck,v:"trustproof" as View,c:"#256B45"},{l:"Driver Portal",i:Smartphone,v:"portal" as View,c:"#641E2B"},{l:"Readiness Engine",i:Gauge,v:"readiness" as View,c:"#9E4D57"}].map(a=>{
                const I=a.i;
                return <button key={a.l} onClick={()=>setView(a.v)} className="flex flex-col items-start gap-2 p-3.5 rounded-xl bg-[#F8F3E9]/60 border border-[#E8DED0] hover:bg-[#FFFFFF] hover:border-[#B8757D]/60 hover:shadow-sm transition-all text-left group cursor-pointer"><span className="w-8 h-8 rounded-lg flex items-center justify-center" style={{background:a.c+"18",color:a.c}}><I size={16}/></span><span className="text-[12px] font-bold text-[#302421] group-hover:text-[#49131F]">{a.l}</span></button>;
              })}
            </div>
          </Card>
          <Card className="p-5 sm:p-6">
            <h3 className="font-display font-bold text-[17px] text-[#302421] mb-3.5 flex items-center gap-2"><Activity size={16} className="text-[#641E2B]"/> Recent Activities</h3>
            <div className="space-y-3.5">
              {activities.map((a,i)=>(
                <div key={i} className="flex gap-3">
                  <div className="flex flex-col items-center"><div className="w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0" style={{background:a.color+"1A",color:a.color}}>{a.icon}</div>{i<activities.length-1 && <div className="w-px flex-1 bg-[#E8DED0] mt-1"/>}</div>
                  <div className="pb-1 min-w-0"><div className="text-[12px] font-medium text-[#302421] leading-snug">{a.text}</div><div className="text-[10px] text-[#81736D] font-semibold mt-0.5">{a.time} · {a.user}</div></div>
                </div>
              ))}
            </div>
          </Card>
        </div>
        <Card className="lg:col-span-2 overflow-hidden">
          <div className="px-5 sm:px-6 py-4 flex items-center justify-between border-b border-[#E8DED0]">
            <div><h3 className="font-display font-bold text-[17px] text-[#302421]">Recent Shipments</h3><p className="text-[12px] text-[#81736D] mt-0.5">Latest activity across the network</p></div>
            <button onClick={()=>setView("shipments")} className="text-[12px] font-bold text-[#641E2B] hover:text-[#49131F] flex items-center gap-1 cursor-pointer">View all <ChevronRight size={14}/></button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-[13px] min-w-[560px]">
              <thead><tr className="text-left text-[11px] uppercase tracking-wider text-[#81736D] bg-[#F8F3E9]/70 border-b border-[#E8DED0]"><th className="px-5 py-3 font-bold">Tracking</th><th className="px-3 py-3 font-bold">Route</th><th className="px-3 py-3 font-bold">Driver</th><th className="px-3 py-3 font-bold">ETA</th><th className="px-3 py-3 font-bold">Status</th><th className="px-3 py-3 font-bold">Progress</th></tr></thead>
              <tbody>
                {shipments.slice(0,6).map(s=>(
                  <tr key={s.id} className="border-b border-[#E8DED0]/60 hover:bg-[#F8F3E9]/70 cursor-pointer transition-colors" onClick={()=>setView("tracking")}>
                    <td className="px-5 py-3.5"><span className="mono text-[12px] font-bold text-[#641E2B]">{s.tracking}</span><div className="text-[11px] text-[#81736D]">{s.shipper}</div></td>
                    <td className="px-3 py-3.5"><div className="font-semibold text-[#302421] text-[12px]">{s.origin}</div><div className="text-[11px] text-[#81736D]">→ {s.destination}</div></td>
                    <td className="px-3 py-3.5 text-[#302421] text-[12px] font-medium">{s.driver}</td>
                    <td className="px-3 py-3.5 text-[#81736D] text-[12px]">{s.eta}</td>
                    <td className="px-3 py-3.5"><Badge status={s.status}/></td>
                    <td className="px-3 py-3.5"><div className="flex items-center gap-2"><div className="w-16 h-1.5 bg-[#F3ECE0] rounded-full overflow-hidden"><div className="h-full rounded-full" style={{width:`${s.progress}%`,background:s.status==="Failed"?"#A4232E":"#641E2B"}}/></div><span className="text-[11px] font-bold text-[#81736D]">{s.progress}%</span></div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}
