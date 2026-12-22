"use client";
import { detailFor, type Shipment } from "@/lib/data";

/** Decorative barcode derived deterministically from the tracking ID digits. */
export function Barcode({tracking,className=""}:{tracking:string;className?:string}){
  const digits = tracking.replace(/\D/g,"").padEnd(12,"0").slice(0,12);
  const bars = digits.split("").flatMap(ch=>{
    const n = parseInt(ch);
    return [n%3===0?3:n%2===0?2:1, n%2===0?1:2];
  });
  return (
    <div className={`flex items-stretch gap-[2px] ${className}`} aria-hidden>
      {bars.map((w,i)=><span key={i} className="bg-[#302421]" style={{width:w*1.6,height:"100%",minHeight:36}}/>)}
    </div>
  );
}

export function ShippingLabel({shipment}:{shipment:Shipment}){
  const d = detailFor(shipment);
  return (
    <div className="bg-[#FFFDF8] border-2 border-[#49131F] rounded-xl overflow-hidden text-[#302421]">
      <div className="bg-[#49131F] text-[#F8F3E9] px-4 py-2.5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="w-7 h-7 rounded-lg bg-[#641E2B] border border-[#B8757D]/45 flex items-center justify-center font-bold text-[13px]">S</span>
          <div><div className="font-display font-bold text-[14px] leading-none">ShipSmart <span className="text-[#D9A1A8]">360</span></div><div className="text-[8px] text-[#E6D6D0]/80 font-semibold tracking-widest uppercase mt-0.5">Shipping Label</div></div>
        </div>
        <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${shipment.service==="Express"?"bg-[#B8757D] text-[#FFFDF8]":"bg-[#641E2B] text-[#F8F3E9]"}`}>{shipment.service.toUpperCase()}</span>
      </div>
      <div className="p-4 space-y-3">
        <div className="text-center">
          <Barcode tracking={shipment.tracking} className="justify-center"/>
          <div className="mono font-bold text-[15px] tracking-[0.2em] mt-1.5 text-[#302421]">{shipment.tracking}</div>
        </div>
        <div className="grid grid-cols-2 gap-3 text-[11px]">
          <div className="border border-[#E8DED0] rounded-lg p-2.5 bg-[#FFFFFF]">
            <div className="text-[8px] font-bold uppercase tracking-widest text-[#81736D]">From (Sender)</div>
            <div className="font-bold text-[12px] mt-1 leading-tight text-[#302421]">{d.senderName}</div>
            <div className="text-[#81736D] leading-snug mt-0.5">{d.senderAddress}<br/>{d.senderCity} · PIN {d.senderPin}<br/>{d.senderPhone}</div>
          </div>
          <div className="border border-[#B8757D]/45 rounded-lg p-2.5 bg-[#F6ECEE]/60">
            <div className="text-[8px] font-bold uppercase tracking-widest text-[#641E2B]">To (Receiver)</div>
            <div className="font-bold text-[12px] mt-1 leading-tight text-[#302421]">{d.receiverName}</div>
            <div className="text-[#81736D] leading-snug mt-0.5">{d.receiverAddress}<br/>{d.receiverCity} · PIN {d.receiverPin}<br/>{d.receiverPhone}</div>
          </div>
        </div>
        <div className="grid grid-cols-4 gap-2 text-center text-[10px]">
          <div className="bg-[#F8F3E9] rounded-lg py-2"><div className="font-bold text-[12px] text-[#302421]">{d.chargeableWeight} kg</div><div className="text-[#81736D] font-bold uppercase text-[8px]">Chargeable</div></div>
          <div className="bg-[#F8F3E9] rounded-lg py-2"><div className="font-bold text-[12px] text-[#302421]">{d.numPackages}</div><div className="text-[#81736D] font-bold uppercase text-[8px]">Packages</div></div>
          <div className="bg-[#F8F3E9] rounded-lg py-2"><div className="font-bold text-[12px] text-[#302421]">{d.lengthCm}×{d.widthCm}×{d.heightCm}</div><div className="text-[#81736D] font-bold uppercase text-[8px]">Dims (cm)</div></div>
          <div className="bg-[#F8F3E9] rounded-lg py-2"><div className="font-bold text-[12px] text-[#641E2B]">${shipment.cost}</div><div className="text-[#81736D] font-bold uppercase text-[8px]">Freight</div></div>
        </div>
        <div className="flex justify-between items-center text-[10px] text-[#81736D] font-semibold border-t border-dashed border-[#E8DED0] pt-2.5">
          <span>Pickup: {d.pickupDate} · {d.pickupWindow}</span>
          <span>Booked: {d.bookingDate}</span>
        </div>
        <div className="text-[9px] text-[#81736D] text-center">Scan barcode at any ShipSmart hub · Keep label on outer packaging · shipsmart360.com/track</div>
      </div>
    </div>
  );
}

/** Open a print-friendly window containing only the shipping label. */
export function printLabel(shipment:Shipment){
  const d = detailFor(shipment);
  const w = window.open("","_blank","width=520,height=720");
  if(!w){ return; }
  w.document.write(`<!DOCTYPE html><html><head><title>Shipping Label ${shipment.tracking}</title><style>
    body{font-family:Arial,sans-serif;margin:24px;color:#302421;background:#FFFDF8}
    .label{border:2px solid #49131F;border-radius:12px;overflow:hidden;max-width:460px;margin:0 auto;background:#FFFDF8}
    .head{background:#49131F;color:#F8F3E9;padding:12px 16px;display:flex;justify-content:space-between;align-items:center}
    .body{padding:16px}
    .grid{display:flex;gap:12px;margin-top:12px}
    .box{flex:1;border:1px solid #E8DED0;border-radius:8px;padding:10px;font-size:12px;background:#FFFFFF}
    .lbl{font-size:9px;font-weight:bold;letter-spacing:2px;color:#81736D;text-transform:uppercase}
    .name{font-weight:bold;font-size:13px;margin-top:4px;color:#302421}
    .meta{display:flex;gap:8px;margin-top:12px}
    .m{flex:1;background:#F8F3E9;border-radius:8px;padding:8px;text-align:center;font-size:11px;color:#81736D}
    .m b{display:block;font-size:13px;color:#302421}
    .track{text-align:center;font-family:monospace;font-weight:bold;font-size:18px;letter-spacing:4px;margin-top:6px;color:#302421}
    .bars{display:flex;justify-content:center;gap:2px;height:44px}
    .bars span{background:#302421}
    .foot{font-size:10px;color:#81736D;text-align:center;margin-top:12px}
  </style></head><body>
    <div class="label">
      <div class="head"><b>ShipSmart 360 — Shipping Label</b><span>${shipment.service.toUpperCase()}</span></div>
      <div class="body">
        <div class="bars">${shipment.tracking.replace(/\D/g,"").padEnd(12,"0").slice(0,12).split("").flatMap(ch=>{const n=parseInt(ch);return [n%3===0?3:n%2===0?2:1,n%2===0?1:2];}).map(x=>`<span style="width:${x*1.6}px"></span>`).join("")}</div>
        <div class="track">${shipment.tracking}</div>
        <div class="grid">
          <div class="box"><div class="lbl">From (Sender)</div><div class="name">${d.senderName}</div>${d.senderAddress}<br/>${d.senderCity} · PIN ${d.senderPin}<br/>${d.senderPhone}</div>
          <div class="box"><div class="lbl">To (Receiver)</div><div class="name">${d.receiverName}</div>${d.receiverAddress}<br/>${d.receiverCity} · PIN ${d.receiverPin}<br/>${d.receiverPhone}</div>
        </div>
        <div class="meta">
          <div class="m"><b>${d.chargeableWeight} kg</b>Chargeable</div>
          <div class="m"><b>${d.numPackages}</b>Packages</div>
          <div class="m"><b>${d.lengthCm}×${d.widthCm}×${d.heightCm}</b>Dims cm</div>
          <div class="m"><b>$${shipment.cost}</b>Freight</div>
        </div>
        <div class="foot">Pickup: ${d.pickupDate} · ${d.pickupWindow} &nbsp;|&nbsp; Booked: ${d.bookingDate} &nbsp;|&nbsp; shipsmart360.com/track</div>
      </div>
    </div>
    <script>window.onload=function(){window.print();}</script>
  </body></html>`);
  w.document.close();
}
