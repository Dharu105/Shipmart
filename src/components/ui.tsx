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
export const inputCls = "w-full px-3.5 py-2.5 rounded-xl border border-[#E8DED0] bg-[#FFFDF8] text-[13px] font-medium text-[#302421] placeholder:text-[#81736D]/70 focus:border-[#641E2B] focus:bg-[#FFFFFF] focus:ring-2 focus:ring-[#641E2B]/15 transition-all";
export const labelCls = "block text-[11px] font-bold uppercase tracking-[0.08em] text-[#81736D] mb-1.5";
