"use client";
import { useEffect } from "react";
import { createPortal } from "react-dom";
import { AlertCircle, Loader2, RotateCw, X, type LucideIcon } from "lucide-react";
import { statusColor, statusBg } from "@/lib/data";

export function Badge({status}:{status:string}){
  return (
    <span
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap border border-black/5"
      style={{background:statusBg(status),color:statusColor(status)}}
    >
      <span className="w-1.5 h-1.5 rounded-full" style={{background:statusColor(status)}}/>
      {status}
    </span>
  );
}

export function Card({children,className=""}:{children:React.ReactNode;className?:string}){
  return (
    <div className={`bg-[#FFFDF8] rounded-2xl border border-[#E8DED0] shadow-[0_2px_12px_rgba(73,19,31,0.045)] ${className}`}>
      {children}
    </div>
  );
}

export function PageHead({title,sub,actions}:{title:string;sub:string;actions?:React.ReactNode}){
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 mb-6 pb-4 border-b border-[#E8DED0]/80">
      <div>
        <h1 className="font-display text-[25px] sm:text-[28px] font-bold text-[#302421] leading-tight">{title}</h1>
        <p className="text-[13px] text-[#81736D] mt-1 font-medium">{sub}</p>
      </div>
      {actions && <div className="flex gap-2.5 flex-wrap items-center">{actions}</div>}
    </div>
  );
}

export const btnPrimary = "inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#49131F] hover:bg-[#641E2B] active:scale-[0.99] text-[#F8F3E9] text-[13px] font-semibold shadow-[0_2px_8px_rgba(73,19,31,0.2)] transition-all cursor-pointer disabled:opacity-45 disabled:pointer-events-none";
export const btnGhost = "inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F8F3E9] border border-[#641E2B]/30 hover:border-[#641E2B] hover:bg-[#FFFFFF] active:scale-[0.99] text-[#49131F] text-[13px] font-semibold transition-all cursor-pointer disabled:opacity-45 disabled:pointer-events-none";
export const btnDanger = "inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FBE8EA] text-[#A4232E] text-[13px] font-semibold hover:bg-[#F5D3D7] transition cursor-pointer disabled:opacity-45 disabled:pointer-events-none";
export const inputCls = "w-full px-3.5 py-2.5 rounded-xl border border-[#E8DED0] bg-[#FFFDF8] text-[13px] font-medium text-[#302421] placeholder:text-[#81736D]/70 focus:border-[#641E2B] focus:bg-[#FFFFFF] focus:ring-2 focus:ring-[#641E2B]/15 transition-all";
export const labelCls = "block text-[11px] font-bold uppercase tracking-[0.08em] text-[#81736D] mb-1.5";
export const th = "px-4 py-3 font-bold";
export const td = "px-4 py-3 align-top";
export const theadRow = "text-left text-[11px] uppercase tracking-wider text-[#81736D] bg-[#F8F3E9]/85 border-b border-[#E8DED0]";

export function Field({label,children,hint,className=""}:{label:string;children:React.ReactNode;hint?:React.ReactNode;className?:string}){
  return (
    <label className={`block ${className}`}>
      <span className={labelCls}>{label}</span>
      {children}
      {hint && <span className="block text-[11px] text-[#81736D] mt-1">{hint}</span>}
    </label>
  );
}

export function Spinner({label="Loading…"}:{label?:string}){
  return <div className="flex items-center justify-center gap-2 py-10 text-[13px] font-medium text-[#81736D]"><Loader2 size={16} className="animate-spin"/>{label}</div>;
}

export function ErrorNote({message,onRetry,className=""}:{message?:string|null;onRetry?:()=>void;className?:string}){
  if(!message) return null;
  return (
    <div role="alert" className={`bg-[#FBE8EA] border border-[#A4232E]/25 text-[#A4232E] rounded-xl px-3.5 py-3 flex items-center gap-2.5 text-[13px] font-medium ${className}`}>
      <AlertCircle size={16} className="shrink-0"/><span className="flex-1">{message}</span>
      {onRetry && <button type="button" onClick={onRetry} className="inline-flex items-center gap-1 font-bold cursor-pointer"><RotateCw size={13}/>Retry</button>}
    </div>
  );
}

export function Empty({icon:Icon,title,text,action}:{icon:LucideIcon;title:string;text?:string;action?:React.ReactNode}){
  return (
    <div className="flex flex-col items-center text-center px-6 py-12">
      <div className="w-12 h-12 rounded-2xl bg-[#F4E7E9] text-[#641E2B] flex items-center justify-center mb-3"><Icon size={22}/></div>
      <div className="font-display font-bold text-[16px] text-[#302421]">{title}</div>
      {text && <p className="text-[12px] text-[#81736D] mt-1 max-w-sm">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Modal({title,sub,onClose,children,wide}:{title:React.ReactNode;sub?:React.ReactNode;onClose:()=>void;children:React.ReactNode;wide?:boolean}){
  useEffect(()=>{
    const onKey=(e:KeyboardEvent)=>{ if(e.key==="Escape") onClose(); };
    document.addEventListener("keydown",onKey);
    return ()=>document.removeEventListener("keydown",onKey);
  },[onClose]);
  // Keep the page behind from scrolling.
  useEffect(()=>{
    const before=document.body.style.overflow;
    document.body.style.overflow="hidden";
    return ()=>{ document.body.style.overflow=before; };
  },[]);
  // Rendered on <body> so no parent's layout or animation can trap the overlay.
  return createPortal(
    <div className="fixed inset-0 z-50 bg-[#302421]/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" className={`bg-[#FFFDF8] border border-[#E8DED0] w-full ${wide?"max-w-2xl":"max-w-lg"} rounded-t-3xl sm:rounded-3xl max-h-[92vh] overflow-y-auto shadow-2xl anim-in`} onClick={e=>e.stopPropagation()}>
        <div className="p-5 border-b border-[#E8DED0] flex items-start justify-between gap-3 sticky top-0 bg-[#FFFDF8] z-10">
          <div className="min-w-0"><h3 className="font-display font-bold text-[18px] text-[#302421]">{title}</h3>{sub && <div className="text-[12px] text-[#81736D] mt-0.5">{sub}</div>}</div>
          <button type="button" aria-label="Close" onClick={onClose} className="p-2 rounded-xl hover:bg-[#F3ECE0] text-[#81736D] shrink-0 cursor-pointer"><X size={18}/></button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>,
    document.body,
  );
}

export function downloadFile(name:string,content:string,type:string){
  const url=URL.createObjectURL(new Blob([content],{type}));
  const a=document.createElement("a");
  a.href=url; a.download=name; a.click();
  URL.revokeObjectURL(url);
}
