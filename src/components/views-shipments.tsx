"use client";
import { useEffect, useState } from "react";
import { Search, Download, Eye, Package, ChevronLeft, ChevronRight, ChevronDown } from "lucide-react";
import { api, useApi } from "@/lib/api-client";
import { SERVICES, STATUSES, formatDate, formatINR, todayIST, toCsv } from "@/lib/data";
import type { ShipmentList } from "@/lib/types";
import { useApp } from "./app-context";
import { ShipmentDrawer } from "./shipment-drawer";
import { Badge, btnGhost, btnPrimary, Card, downloadFile, Empty, ErrorNote, inputCls, PageHead, Spinner, td, th, theadRow } from "./ui";

export function ShipmentsView(){
  const { go, param, toast } = useApp();
  const [q,setQ]=useState(param);
  const [query,setQuery]=useState(param);
  const [status,setStatus]=useState("");
  const [service,setService]=useState("");
  const [sort,setSort]=useState("newest");
  const [page,setPage]=useState(1);
  const [selected,setSelected]=useState<string|null>(null);
  const [exporting,setExporting]=useState(false);
  const perPage=10;

  // Wait for typing to pause before searching.
  useEffect(()=>{ const t=setTimeout(()=>{ setQuery(q.trim()); setPage(1); },300); return ()=>clearTimeout(t); },[q]);

  const filters = new URLSearchParams({ ...(query && {q:query}), ...(status && {status}), ...(service && {service}), sort });
  const { data, error, loading, reload } = useApi<ShipmentList>(`/api/shipments?${filters}&page=${page}&pageSize=${perPage}`, { keepPrevious: true, refreshMs: 60_000 });
  const rows = data?.items ?? [];
  const total = data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total/perPage));
  const counts = data?.counts ?? {};
  const all = Object.values(counts).reduce((a,b)=>a+b,0);

  const exportCsv=async()=>{
    setExporting(true);
    try{
      const items: ShipmentList["items"] = [];
      for(let p=1;p<=20;p++){
        const r = await api<ShipmentList>(`/api/shipments?${filters}&page=${p}&pageSize=500`);
        items.push(...r.items);
        if(items.length>=r.total || !r.items.length) break;
      }
      downloadFile(`shipments-${todayIST()}.csv`, "\ufeff"+toCsv([
        ["Tracking ID","Booked","Status","Service","Sender","Sender city","Sender PIN","Receiver","Receiver phone","Receiver city","Receiver PIN","Chargeable kg","Amount (INR)","COD (INR)","Expected delivery","Delivered","Driver","Courier","Courier number"],
        ...items.map(s=>[s.trackingId,formatDate(s.createdAt),s.status,s.service,s.senderName,s.senderCity,s.senderPincode,s.receiverName,s.receiverPhone,s.receiverCity,s.receiverPincode,s.chargeableWeight,s.totalPaise/100,s.codAmountPaise/100,formatDate(s.expectedDeliveryDate),s.deliveredAt?formatDate(s.deliveredAt):"",s.driverName,s.courierName,s.courierTrackingNumber]),
      ]), "text/csv;charset=utf-8");
      toast(`Exported ${items.length} shipments`);
    }catch(e){ toast((e as Error).message,"error"); }
    setExporting(false);
  };

  return (
    <div className="anim-in">
      <PageHead title="Shipments" sub={`${all} shipments · Search, filter and manage every booking`} actions={<><button className={btnGhost} onClick={exportCsv} disabled={exporting||!total}><Download size={15}/> {exporting?"Exporting…":"Export CSV"}</button><button className={btnPrimary} onClick={()=>go("book")}><Package size={15}/> New Shipment</button></>}/>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 mb-5">
        {[{l:"Total Shipments",v:all,c:"#641E2B"},{l:"In Transit",v:counts["In Transit"]??0,c:"#7B2838"},{l:"Delivered",v:counts["Delivered"]??0,c:"#256B45"},{l:"Delivery Failed",v:counts["Delivery Failed"]??0,c:"#A4232E"}].map(c=>(
          <Card key={c.l} className="p-4 flex items-center justify-between"><div><div className="text-[11px] font-bold text-[#81736D] uppercase tracking-wider">{c.l}</div><div className="font-display text-[24px] font-bold mt-1" style={{color:c.c}}>{data?c.v:"…"}</div></div><div className="w-2 h-10 rounded-full" style={{background:c.c}}/></Card>
        ))}
      </div>
      <ErrorNote message={error} onRetry={reload} className="mb-4"/>
      <Card className="overflow-hidden">
        <div className="p-4 border-b border-[#E8DED0] flex flex-wrap gap-3 items-center">
          <div className="relative flex-1 min-w-[220px] max-w-sm"><Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#81736D]"/><input value={q} onChange={e=>setQ(e.target.value)} placeholder="Search tracking ID, name, city, phone…" aria-label="Search shipments" className={inputCls+" pl-10"}/></div>
          <div className="flex gap-1.5 flex-wrap">{["",...STATUSES].map(f=><button key={f} onClick={()=>{setStatus(f);setPage(1);}} className={`px-3 py-1.5 rounded-full text-[11px] font-bold transition-all cursor-pointer ${status===f?"bg-[#49131F] text-[#F8F3E9] shadow-sm":"bg-[#F3ECE0] text-[#81736D] hover:text-[#302421] hover:bg-[#EAE0CE]"}`}>{f||"All"}{f&&counts[f]?` ${counts[f]}`:""}</button>)}</div>
          <div className="flex gap-2 ml-auto">
            <select aria-label="Service" value={service} onChange={e=>{setService(e.target.value);setPage(1);}} className={inputCls+" !w-auto !py-2 !text-[12px]"}><option value="">All services</option>{SERVICES.map(s=><option key={s}>{s}</option>)}</select>
            <div className="relative"><select aria-label="Sort" value={sort} onChange={e=>{setSort(e.target.value);setPage(1);}} className={inputCls+" !w-auto !py-2 !text-[12px] !pr-8 appearance-none"}><option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="cost-desc">Amount: high to low</option><option value="cost-asc">Amount: low to high</option></select><ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#81736D] pointer-events-none"/></div>
          </div>
        </div>
        {!data && loading ? <Spinner/> : !rows.length ? (
          all ? <Empty icon={Search} title="No shipments match" action={<button className={btnGhost} onClick={()=>{setQ("");setStatus("");setService("");}}>Clear filters</button>}/>
              : <Empty icon={Package} title="No shipments yet" text="Book your first shipment or upload a spreadsheet." action={<button className={btnPrimary} onClick={()=>go("book")}>Book a shipment</button>}/>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-[13px] min-w-[900px]">
              <thead><tr className={theadRow}>{["Tracking ID","Sender","Receiver","Booked","Status","Service","Amount","Driver",""].map((h,i)=><th key={i} className={th}>{h}</th>)}</tr></thead>
              <tbody>
                {rows.map(s=>(
                  <tr key={s.id} className="border-b border-[#E8DED0]/60 hover:bg-[#F6ECEE]/55 transition-colors cursor-pointer" onClick={()=>setSelected(s.id)}>
                    <td className={td}><span className="mono text-[12px] font-bold text-[#641E2B]">{s.trackingId}</span>{s.courierTrackingNumber && <div className="text-[11px] text-[#81736D]">{s.courierName}</div>}</td>
                    <td className={td}><div className="font-semibold text-[12px]">{s.senderName}</div><div className="text-[11px] text-[#81736D]">{s.senderCity}</div></td>
                    <td className={td}><div className="font-semibold text-[12px]">{s.receiverName}</div><div className="text-[11px] text-[#81736D]">{s.receiverCity} {s.receiverPincode}</div></td>
                    <td className={td+" text-[12px] whitespace-nowrap"}>{formatDate(s.createdAt)}</td>
                    <td className={td}><Badge status={s.status}/></td>
                    <td className={td+" text-[12px] font-semibold"}>{s.service}</td>
                    <td className={td+" font-bold whitespace-nowrap"}>{formatINR(s.totalPaise)}{s.codAmountPaise>0&&<div className="text-[10px] font-bold text-[#9E5E16]">COD {formatINR(s.codAmountPaise)}</div>}</td>
                    <td className={td+" text-[12px]"}>{s.driverName??<span className="text-[#81736D]">Unassigned</span>}</td>
                    <td className={td}><button aria-label={`Open ${s.trackingId}`} onClick={e=>{e.stopPropagation();setSelected(s.id);}} className="p-1.5 rounded-lg hover:bg-[#F3ECE0] text-[#81736D] hover:text-[#641E2B] cursor-pointer"><Eye size={16}/></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {total>0 && (
          <div className="px-5 py-3.5 flex items-center justify-between border-t border-[#E8DED0]">
            <span className="text-[12px] text-[#81736D] font-medium">{(page-1)*perPage+1}–{Math.min(page*perPage,total)} of {total}</span>
            <div className="flex gap-1.5 items-center text-[12px] font-bold">
              <button aria-label="Previous page" className={btnGhost+" !px-2 !py-1.5"} disabled={page<=1} onClick={()=>setPage(p=>p-1)}><ChevronLeft size={14}/></button>
              <span className="px-2">{page} / {pages}</span>
              <button aria-label="Next page" className={btnGhost+" !px-2 !py-1.5"} disabled={page>=pages} onClick={()=>setPage(p=>p+1)}><ChevronRight size={14}/></button>
            </div>
          </div>
        )}
      </Card>
      {selected && <ShipmentDrawer id={selected} onClose={()=>setSelected(null)} onChanged={reload}/>}
    </div>
  );
}
