"use client";
import { useMemo, useState } from "react";
import { User, MapPin, Package, ClipboardCheck, CheckCircle2, ArrowRight, ArrowLeft, ArrowLeftRight, ShieldCheck, Clock, DollarSign, Printer, Download, Search, Eye, RotateCcw, Scale, Ruler, Boxes, CalendarDays } from "lucide-react";
import { Card, PageHead, btnPrimary, btnGhost, inputCls, labelCls } from "./ui";
import { cities, volumetricWeight, chargeableWeight, calcPrice, generateTrackingId, type Shipment } from "@/lib/data";
import { ShippingLabel, printLabel } from "./shipping-label";
import type { View } from "./layout";

type Party = { name:string; phone:string; email:string; address:string; city:string; pin:string };
const emptyParty = (city:string):Party=>({name:"",phone:"",email:"",address:"",city,pin:""});

const todayISO = ()=>{ const d=new Date(); return d.toISOString().slice(0,10); };
const addDaysISO = (n:number)=>{ const d=new Date(); d.setDate(d.getDate()+n); return d.toISOString().slice(0,10); };
const prettyDate = (iso:string)=>{ if(!iso) return "—"; const d=new Date(iso+"T00:00:00"); return d.toLocaleDateString("en-US",{weekday:"short",month:"short",day:"numeric",year:"numeric"}); };

function Field({label,error,children}:{label:string;error?:string;children:React.ReactNode}){
  return <div><label className={labelCls}>{label}</label>{children}{error && <div className="text-[11px] font-semibold text-[#A4232E] mt-1">{error}</div>}</div>;
}
const errCls = (e?:string)=> e ? " !border-[#A4232E] !ring-2 !ring-[#A4232E]/15" : "";

export function BookView({onBook,toast,setView,onTrack}:{onBook:(s:Shipment)=>void;toast:(m:string)=>void;setView?:(v:View)=>void;onTrack?:(tracking:string)=>void}){
  const [step,setStep]=useState(1);
  const [trackingId]=useState(generateTrackingId());
  const [sender,setSender]=useState<Party>({...emptyParty("Chicago, IL"),name:"Jordan Lee",phone:"+1 (312) 555-0148",email:"jordan.lee@novaelectronics.com",address:"1200 W Fulton Market, Suite 400",pin:"60607"});
  const [receiver,setReceiver]=useState<Party>({...emptyParty("Dallas, TX"),name:"Priya Sharma",phone:"+1 (214) 555-0192",email:"priya.sharma@atlasretail.com",address:"4500 Lemmon Ave, Floor 3",pin:"75204"});
  const [pkg,setPkg]=useState({description:"Consumer electronics — 24 units, fragile",actualWeight:"12",length:"40",width:"30",height:"25",numPackages:"1",service:"Express"});
  const [pickup,setPickup]=useState({date:todayISO(),window:"9:00 AM – 12:00 PM"});
  const [errors,setErrors]=useState<Record<string,string>>({});
  const [booked,setBooked]=useState<Shipment|null>(null);
  const [showLabel,setShowLabel]=useState(false);

  const L=parseFloat(pkg.length)||0, W=parseFloat(pkg.width)||0, H=parseFloat(pkg.height)||0;
  const actualPer=parseFloat(pkg.actualWeight)||0, nPkg=Math.max(1,parseInt(pkg.numPackages)||1);
  const volPer = volumetricWeight(L,W,H);
  const volTotal = volPer*nPkg;
  const actualTotal = actualPer*nPkg;
  const chargeable = chargeableWeight(actualTotal, volTotal);
  const price = useMemo(()=>calcPrice(pkg.service, chargeable, nPkg),[pkg.service,chargeable,nPkg]);
  const volWins = volTotal>actualTotal;

  const validateParty=(p:Party,prefix:string)=>{
    const e:Record<string,string>={};
    if(!p.name.trim()) e[prefix+"Name"]="Name is required";
    if(!/^[+\d][\d\s\-()]{7,}$/.test(p.phone.trim())) e[prefix+"Phone"]="Enter a valid phone number";
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email.trim())) e[prefix+"Email"]="Enter a valid email";
    if(!p.address.trim()) e[prefix+"Address"]="Address is required";
    if(!p.city) e[prefix+"City"]="Select a city";
    if(!/^\d{5}$/.test(p.pin.trim())) e[prefix+"Pin"]="PIN must be 5 digits";
    return e;
  };
  const validatePkg=()=>{
    const e:Record<string,string>={};
    if(!pkg.description.trim()) e.description="Description is required";
    if(!(actualPer>0)) e.actualWeight="Weight must be greater than 0";
    if(!(L>0)) e.length="Enter length";
    if(!(W>0)) e.width="Enter width";
    if(!(H>0)) e.height="Enter height";
    if(!(nPkg>=1&&nPkg<=50)) e.numPackages="1–50 packages";
    if(!pickup.date) e.pickupDate="Select a pickup date";
    if(pickup.date<todayISO()) e.pickupDate="Pickup date cannot be in the past";
    return e;
  };
  const next=()=>{
    if(step===1){ const e=validateParty(sender,"sender"); setErrors(e); if(Object.keys(e).length) return toast("Please fix the highlighted sender fields"); }
    if(step===2){ const e=validateParty(receiver,"receiver"); setErrors(e); if(Object.keys(e).length) return toast("Please fix the highlighted receiver fields"); }
    if(step===3){ const e=validatePkg(); setErrors(e); if(Object.keys(e).length) return toast("Please fix the highlighted package fields"); }
    setStep(step+1);
  };
  const swap=()=>{ setSender({...receiver}); setReceiver({...sender}); toast("Sender and receiver swapped"); };

  const confirm=()=>{
    const s:Shipment={
      id:Date.now().toString(), tracking:trackingId,
      shipper:sender.name, receiver:receiver.name, origin:sender.city, destination:receiver.city,
      status:"Pending", service:pkg.service, weight:actualTotal.toFixed(1)+" kg", cost:Math.round(price.total),
      driver:"— Unassigned", eta:"Pickup "+prettyDate(pickup.date), date:"Today", progress:4,
      hub:sender.city.split(",")[0]+" Hub", priority:pkg.service as any,
      senderName:sender.name,senderPhone:sender.phone,senderEmail:sender.email,senderAddress:sender.address,senderCity:sender.city,senderPin:sender.pin,
      receiverName:receiver.name,receiverPhone:receiver.phone,receiverEmail:receiver.email,receiverAddress:receiver.address,receiverCity:receiver.city,receiverPin:receiver.pin,
      description:pkg.description,actualWeight:actualPer,lengthCm:L,widthCm:W,heightCm:H,numPackages:nPkg,
      volumetricWeight:Math.round(volTotal*10)/10,chargeableWeight:Math.round(chargeable*10)/10,
      pickupDate:prettyDate(pickup.date),pickupWindow:pickup.window,bookingDate:prettyDate(todayISO()),
    };
    onBook(s);
    fetch("/api/shipments",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({
      trackingId,shipper:sender.name,receiver:receiver.name,origin:sender.city,destination:receiver.city,status:"Pending",service:pkg.service,
      weightKg:Math.round(chargeable*10)/10,cost:Math.round(price.total),
      senderName:sender.name,senderPhone:sender.phone,senderEmail:sender.email,senderAddress:sender.address,senderCity:sender.city,senderPin:sender.pin,
      receiverName:receiver.name,receiverPhone:receiver.phone,receiverEmail:receiver.email,receiverAddress:receiver.address,receiverCity:receiver.city,receiverPin:receiver.pin,
      description:pkg.description,actualWeight:actualPer,lengthCm:L,widthCm:W,heightCm:H,numPackages:nPkg,
      volumetricWeight:Math.round(volTotal*10)/10,chargeableWeight:Math.round(chargeable*10)/10,
      pickupDate:prettyDate(pickup.date),pickupWindow:pickup.window,
    })}).catch(()=>{});
    setBooked(s); setStep(5); setShowLabel(true);
    toast("Shipment "+trackingId+" booked — confirmation sent to "+sender.email);
  };

  const steps=[{n:1,l:"Sender",i:User},{n:2,l:"Receiver",i:MapPin},{n:3,l:"Package & Pickup",i:Package},{n:4,l:"Review & Confirm",i:ClipboardCheck}];

  const partyFields=(p:Party,setP:(p:Party)=>void,prefix:string)=>(
    <div className="grid sm:grid-cols-2 gap-4">
      <Field label="Full Name" error={errors[prefix+"Name"]}><input className={inputCls+errCls(errors[prefix+"Name"])} value={p.name} onChange={e=>setP({...p,name:e.target.value})} placeholder="e.g. Jordan Lee"/></Field>
      <Field label="Phone Number" error={errors[prefix+"Phone"]}><input className={inputCls+errCls(errors[prefix+"Phone"])} value={p.phone} onChange={e=>setP({...p,phone:e.target.value})} placeholder="+1 (___) ___-____"/></Field>
      <Field label="Email Address" error={errors[prefix+"Email"]}><input className={inputCls+errCls(errors[prefix+"Email"])} value={p.email} onChange={e=>setP({...p,email:e.target.value})} placeholder="name@company.com"/></Field>
      <Field label="City" error={errors[prefix+"City"]}><select className={inputCls+errCls(errors[prefix+"City"])} value={p.city} onChange={e=>setP({...p,city:e.target.value})}><option value="">Select city…</option>{cities.map(c=><option key={c}>{c}</option>)}</select></Field>
      <div className="sm:col-span-2"><Field label={prefix==="sender"?"Pickup Address":"Delivery Address"} error={errors[prefix+"Address"]}><input className={inputCls+errCls(errors[prefix+"Address"])} value={p.address} onChange={e=>setP({...p,address:e.target.value})} placeholder="Street, building, floor…"/></Field></div>
      <Field label="PIN Code" error={errors[prefix+"Pin"]}><input className={inputCls+errCls(errors[prefix+"Pin"])} value={p.pin} onChange={e=>setP({...p,pin:e.target.value.replace(/\D/g,"").slice(0,5)})} placeholder="5-digit PIN" inputMode="numeric"/></Field>
      <div className="flex items-end"><div className="bg-[#F8F3E9] border border-[#E8DED0]/80 rounded-xl px-3.5 py-2.5 text-[11px] text-[#81736D] font-medium w-full">PIN determines the nearest hub & transit time.</div></div>
    </div>
  );

  return (
    <div className="anim-in max-w-6xl mx-auto">
      <PageHead title="Book Shipment" sub="Sender → Receiver · Volumetric pricing · Instant tracking ID & printable label"/>
      {step<5 && (
        <div className="flex items-center mb-6 overflow-x-auto pb-1">
          {steps.map((s,i)=>{ const I=s.i; return (
            <div key={s.n} className="flex items-center shrink-0">
              <button onClick={()=>step>s.n&&setStep(s.n)} className="flex items-center gap-2.5 cursor-pointer">
                <span className={`w-9 h-9 rounded-full flex items-center justify-center transition-all ${step===s.n?"bg-[#641E2B] text-[#FFFDF8] shadow-md shadow-[#641E2B]/25":step>s.n?"bg-[#256B45] text-[#FFFDF8]":"bg-[#EAE0CE] text-[#81736D]"}`}>{step>s.n?<CheckCircle2 size={16}/>:<I size={15}/>}</span>
                <span className={`text-[12px] font-bold whitespace-nowrap ${step===s.n?"text-[#302421]":"text-[#81736D]"}`}>{s.l}</span>
              </button>
              {i<steps.length-1 && <div className={`w-8 sm:w-14 h-0.5 mx-3 rounded ${step>s.n?"bg-[#256B45]":"bg-[#E8DED0]"}`}/>}
            </div>);})}
        </div>
      )}

      {step<5 ? (
        <div className="grid lg:grid-cols-3 gap-5 items-start">
          <Card className="lg:col-span-2 p-6">
            {step===1 && (
              <div className="space-y-4">
                <div className="flex items-center justify-between"><h3 className="font-display font-bold text-[17px] text-[#302421] flex items-center gap-2"><User size={16} className="text-[#641E2B]"/> Sender Details</h3><span className="text-[11px] font-bold text-[#81736D]">Step 1 of 4</span></div>
                {partyFields(sender,setSender,"sender")}
                <button onClick={swap} className="inline-flex items-center gap-2 text-[12px] font-bold text-[#641E2B] hover:text-[#49131F] hover:gap-3 transition-all cursor-pointer"><ArrowLeftRight size={14}/> Swap sender & receiver</button>
              </div>
            )}
            {step===2 && (
              <div className="space-y-4">
                <div className="flex items-center justify-between"><h3 className="font-display font-bold text-[17px] text-[#302421] flex items-center gap-2"><MapPin size={16} className="text-[#256B45]"/> Receiver Details</h3><span className="text-[11px] font-bold text-[#81736D]">Step 2 of 4</span></div>
                {partyFields(receiver,setReceiver,"receiver")}
                <div className="bg-[#E7F3EC] border border-[#256B45]/20 rounded-xl p-3.5 text-[12px] text-[#256B45] flex gap-2"><ShieldCheck size={15} className="shrink-0 mt-0.5"/><span>Delivery updates (SMS + email) will be sent to the receiver automatically at every journey stage.</span></div>
              </div>
            )}
            {step===3 && (
              <div className="space-y-5">
                <div className="flex items-center justify-between"><h3 className="font-display font-bold text-[17px] text-[#302421] flex items-center gap-2"><Package size={16} className="text-[#641E2B]"/> Package Details</h3><span className="text-[11px] font-bold text-[#81736D]">Step 3 of 4</span></div>
                <Field label="Package Description" error={errors.description}><input className={inputCls+errCls(errors.description)} value={pkg.description} onChange={e=>setPkg({...pkg,description:e.target.value})} placeholder="e.g. Electronics, documents, clothing…"/></Field>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  <Field label="Actual Weight (kg / pkg)" error={errors.actualWeight}><input type="number" min="0" step="0.1" className={inputCls+errCls(errors.actualWeight)} value={pkg.actualWeight} onChange={e=>setPkg({...pkg,actualWeight:e.target.value})}/></Field>
                  <Field label="Number of Packages" error={errors.numPackages}><input type="number" min="1" max="50" className={inputCls+errCls(errors.numPackages)} value={pkg.numPackages} onChange={e=>setPkg({...pkg,numPackages:e.target.value})}/></Field>
                  <Field label="Service Type"><select className={inputCls} value={pkg.service} onChange={e=>setPkg({...pkg,service:e.target.value})}><option>Standard</option><option>Express</option></select></Field>
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-2"><Ruler size={14} className="text-[#81736D]"/><span className={labelCls+" !mb-0"}>Dimensions per package (cm)</span></div>
                  <div className="grid grid-cols-3 gap-4">
                    <Field label="Length" error={errors.length}><input type="number" min="0" className={inputCls+errCls(errors.length)} value={pkg.length} onChange={e=>setPkg({...pkg,length:e.target.value})}/></Field>
                    <Field label="Width" error={errors.width}><input type="number" min="0" className={inputCls+errCls(errors.width)} value={pkg.width} onChange={e=>setPkg({...pkg,width:e.target.value})}/></Field>
                    <Field label="Height" error={errors.height}><input type="number" min="0" className={inputCls+errCls(errors.height)} value={pkg.height} onChange={e=>setPkg({...pkg,height:e.target.value})}/></Field>
                  </div>
                  <div className="mt-3 bg-[#F6ECEE] border border-[#B8757D]/35 rounded-xl p-3.5 text-[12px] text-[#49131F]">
                    <div className="font-bold">Volumetric Weight = (L × W × H) ÷ 5000</div>
                    <div className="mt-1 font-mono text-[12px]">({L||0} × {W||0} × {H||0}) ÷ 5000 = <b>{volPer.toFixed(2)} kg</b> per package · × {nPkg} = <b>{volTotal.toFixed(2)} kg</b> total</div>
                    <div className="mt-1">Chargeable weight = max(actual {actualTotal.toFixed(2)} kg, volumetric {volTotal.toFixed(2)} kg) = <b>{chargeable.toFixed(2)} kg</b> {volWins && <span className="font-bold text-[#9E5E16]">(volumetric applies)</span>}</div>
                  </div>
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <Field label="Pickup Date" error={errors.pickupDate}><input type="date" min={todayISO()} className={inputCls+errCls(errors.pickupDate)} value={pickup.date} onChange={e=>setPickup({...pickup,date:e.target.value})}/></Field>
                  <Field label="Pickup Time Window"><select className={inputCls} value={pickup.window} onChange={e=>setPickup({...pickup,window:e.target.value})}><option>9:00 AM – 12:00 PM</option><option>12:00 PM – 3:00 PM</option><option>3:00 PM – 6:00 PM</option><option>6:00 PM – 8:00 PM</option></select></Field>
                </div>
                <div className="flex gap-2 flex-wrap">
                  {[{l:"Today",v:todayISO()},{l:"Tomorrow",v:addDaysISO(1)},{l:"+2 days",v:addDaysISO(2)},{l:"+3 days",v:addDaysISO(3)}].map(c=>(
                    <button key={c.l} onClick={()=>setPickup({...pickup,date:c.v})} className={`px-3.5 py-2 rounded-xl text-[12px] font-bold transition-all cursor-pointer ${pickup.date===c.v?"bg-[#49131F] text-[#F8F3E9] shadow-sm":"bg-[#F3ECE0] text-[#81736D] hover:bg-[#EAE0CE] hover:text-[#302421]"}`}>{c.l} · {prettyDate(c.v).split(",")[0]}</button>
                  ))}
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  {[{n:"Standard",d:"3–5 business days",p:"$24 base + $2.60/kg",c:"#81736D"},{n:"Express",d:"1–2 business days",p:"$42 base + $4.80/kg",c:"#641E2B"}].map(s=>(
                    <button key={s.n} onClick={()=>setPkg({...pkg,service:s.n})} className={`p-4 rounded-2xl border-2 text-left transition-all cursor-pointer ${pkg.service===s.n?"border-[#641E2B] bg-[#F6ECEE]/60 shadow-sm":"border-[#E8DED0] bg-[#FFFDF8] hover:border-[#B8757D]/60"}`}>
                      <div className="flex items-center justify-between"><span className="font-display font-bold text-[15px]" style={{color:s.c}}>{s.n}</span>{pkg.service===s.n && <CheckCircle2 size={16} className="text-[#641E2B]"/>}</div>
                      <div className="text-[12px] text-[#81736D] mt-1 flex items-center gap-1"><Clock size={12}/>{s.d}</div><div className="text-[12px] font-bold text-[#302421] mt-1">{s.p}</div>
                    </button>
                  ))}
                </div>
              </div>
            )}
            {step===4 && (
              <div className="space-y-5">
                <div className="flex items-center justify-between"><h3 className="font-display font-bold text-[17px] text-[#302421] flex items-center gap-2"><ClipboardCheck size={16} className="text-[#641E2B]"/> Review & Confirm</h3><span className="text-[11px] font-bold text-[#81736D]">Step 4 of 4</span></div>
                {[{t:"Sender",p:sender},{t:"Receiver",p:receiver}].map(x=>(
                  <div key={x.t} className="border border-[#E8DED0] bg-[#F8F3E9]/50 rounded-2xl p-4">
                    <div className="flex justify-between items-center"><span className="text-[11px] font-bold uppercase tracking-wider text-[#81736D]">{x.t}</span><button className="text-[11px] font-bold text-[#641E2B] hover:underline cursor-pointer" onClick={()=>setStep(x.t==="Sender"?1:2)}>Edit</button></div>
                    <div className="font-bold text-[14px] text-[#302421] mt-1.5">{x.p.name}</div>
                    <div className="text-[12px] text-[#81736D] mt-0.5">{x.p.address}, {x.p.city} · PIN {x.p.pin}</div>
                    <div className="text-[12px] text-[#81736D]">{x.p.phone} · {x.p.email}</div>
                  </div>
                ))}
                <div className="border border-[#E8DED0] bg-[#F8F3E9]/50 rounded-2xl p-4">
                  <div className="flex justify-between items-center"><span className="text-[11px] font-bold uppercase tracking-wider text-[#81736D]">Package & Pickup</span><button className="text-[11px] font-bold text-[#641E2B] hover:underline cursor-pointer" onClick={()=>setStep(3)}>Edit</button></div>
                  <div className="grid sm:grid-cols-2 gap-x-6 gap-y-1.5 mt-2 text-[12px]">
                    <div className="flex justify-between"><span className="text-[#81736D]">Description</span><span className="font-bold text-[#302421] text-right">{pkg.description}</span></div>
                    <div className="flex justify-between"><span className="text-[#81736D]">Service</span><span className="font-bold text-[#302421]">{pkg.service} · {price.etaDays}</span></div>
                    <div className="flex justify-between"><span className="text-[#81736D]">Actual weight</span><span className="font-bold text-[#302421]">{actualTotal.toFixed(2)} kg ({nPkg} pkg)</span></div>
                    <div className="flex justify-between"><span className="text-[#81736D]">Dimensions</span><span className="font-bold text-[#302421]">{L}×{W}×{H} cm / pkg</span></div>
                    <div className="flex justify-between"><span className="text-[#81736D]">Volumetric weight</span><span className="font-bold text-[#302421]">{volTotal.toFixed(2)} kg</span></div>
                    <div className="flex justify-between"><span className="text-[#81736D]">Chargeable weight</span><span className="font-bold text-[#641E2B]">{chargeable.toFixed(2)} kg</span></div>
                    <div className="flex justify-between"><span className="text-[#81736D]">Pickup</span><span className="font-bold text-[#302421]">{prettyDate(pickup.date)} · {pickup.window}</span></div>
                    <div className="flex justify-between"><span className="text-[#81736D]">Route</span><span className="font-bold text-[#302421]">{sender.city} → {receiver.city}</span></div>
                  </div>
                </div>
                <label className="flex gap-3 bg-[#F8F3E9] border border-[#E8DED0] rounded-xl p-3.5 text-[12px] text-[#302421] cursor-pointer"><input type="checkbox" defaultChecked className="mt-0.5 accent-[#641E2B]"/><span>I confirm the details above are correct and accept the ShipSmart terms. A confirmation email will be sent to both parties.</span></label>
              </div>
            )}
            <div className="flex justify-between mt-6 pt-5 border-t border-[#E8DED0]">
              <button className={btnGhost} disabled={step===1} onClick={()=>setStep(step-1)}><ArrowLeft size={15}/> Back</button>
              {step<4 ? <button className={btnPrimary} onClick={next}>Continue <ArrowRight size={15}/></button> : <button className={btnPrimary} onClick={confirm}><CheckCircle2 size={15}/> Confirm Booking</button>}
            </div>
          </Card>

          {/* Live price panel */}
          <Card className="p-5 sticky top-24">
            <h3 className="font-display font-bold text-[16px] text-[#302421] mb-1 flex items-center gap-2"><DollarSign size={16} className="text-[#641E2B]"/> Price Breakdown</h3>
            <p className="text-[11px] text-[#81736D] mb-4">{pkg.service} · Est. delivery {price.etaDays}</p>
            <div className="space-y-2.5 text-[13px]">
              <div className="flex justify-between"><span className="text-[#81736D]">Base rate ({pkg.service})</span><span className="font-bold text-[#302421]">${price.base.toFixed(2)}</span></div>
              <div className="flex justify-between"><span className="text-[#81736D]">Weight charge · {chargeable.toFixed(1)} kg × ${price.ratePerKg}</span><span className="font-bold text-[#302421]">${price.weightCharge.toFixed(2)}</span></div>
              <div className="flex justify-between"><span className="text-[#81736D]">Fuel surcharge (12%)</span><span className="font-bold text-[#302421]">${price.fuel.toFixed(2)}</span></div>
              <div className="flex justify-between"><span className="text-[#81736D]">Insurance (up to $2,500)</span><span className="font-bold text-[#302421]">${price.insurance.toFixed(2)}</span></div>
              <div className="flex justify-between"><span className="text-[#81736D]">Pickup fee</span><span className="font-bold text-[#302421]">${price.pickupFee.toFixed(2)}</span></div>
              <div className="flex justify-between"><span className="text-[#81736D]">Handling · {nPkg} pkg</span><span className="font-bold text-[#302421]">${price.handling.toFixed(2)}</span></div>
              <div className="border-t border-dashed border-[#E8DED0] pt-3 flex justify-between items-center"><span className="font-bold text-[#302421]">Estimated Total</span><span className="font-display text-[24px] font-bold text-[#641E2B]">${price.total.toFixed(2)}</span></div>
            </div>
            <div className="mt-4 bg-[#F8F3E9] border border-[#E8DED0] rounded-xl p-3.5 space-y-2 text-[11px]">
              <div className="flex justify-between"><span className="text-[#81736D] flex items-center gap-1"><Scale size={12}/> Actual</span><span className="font-bold text-[#302421]">{actualTotal.toFixed(2)} kg</span></div>
              <div className="flex justify-between"><span className="text-[#81736D] flex items-center gap-1"><Boxes size={12}/> Volumetric</span><span className="font-bold text-[#302421]">{volTotal.toFixed(2)} kg</span></div>
              <div className="flex justify-between border-t border-[#E8DED0] pt-2"><span className="text-[#81736D] font-bold">Chargeable</span><span className="font-bold text-[#641E2B]">{chargeable.toFixed(2)} kg</span></div>
            </div>
            <div className="mt-4 bg-[#49131F] text-[#F8F3E9] rounded-xl p-3.5 text-[11px] leading-relaxed border border-[#B8757D]/30">
              <b className="text-[#E6C5C9]">Tracking ID (auto-generated):</b><br/><span className="mono font-bold text-[14px] tracking-wider text-[#FFFDF8]">{trackingId}</span>
            </div>
            <div className="mt-3 flex gap-2 text-[11px] text-[#81736D]"><ShieldCheck size={13} className="shrink-0 mt-0.5 text-[#256B45]"/><span>Covered up to $2,500 · Real-time tracking & printable label included</span></div>
          </Card>
        </div>
      ) : booked && (
        <div className="grid lg:grid-cols-2 gap-5 items-start max-w-5xl mx-auto">
          <Card className="p-8 text-center">
            <div className="w-16 h-16 rounded-full bg-[#E7F3EC] text-[#256B45] flex items-center justify-center mx-auto"><CheckCircle2 size={32}/></div>
            <h3 className="font-display font-bold text-[22px] text-[#302421] mt-4">Booking Confirmed!</h3>
            <p className="text-[13px] text-[#81736D] mt-1">Confirmation sent to {sender.email} & {receiver.email}. Courier pickup scheduled for {prettyDate(pickup.date)}.</p>
            <div className="bg-[#F8F3E9] border border-[#E8DED0] rounded-2xl p-4 mt-5 text-left space-y-2 text-[13px]">
              <div className="flex justify-between"><span className="text-[#81736D]">Tracking ID</span><span className="mono font-bold text-[#641E2B]">{trackingId}</span></div>
              <div className="flex justify-between"><span className="text-[#81736D]">Route</span><span className="font-bold text-[#302421]">{sender.city} → {receiver.city}</span></div>
              <div className="flex justify-between"><span className="text-[#81736D]">Service</span><span className="font-bold text-[#302421]">{pkg.service} · {price.etaDays}</span></div>
              <div className="flex justify-between"><span className="text-[#81736D]">Chargeable weight</span><span className="font-bold text-[#302421]">{chargeable.toFixed(2)} kg</span></div>
              <div className="flex justify-between"><span className="text-[#81736D]">Total</span><span className="font-bold text-[#641E2B]">${price.total.toFixed(2)}</span></div>
              <div className="flex justify-between"><span className="text-[#81736D]">Pickup</span><span className="font-bold text-[#302421]">{prettyDate(pickup.date)} · {pickup.window}</span></div>
            </div>
            <div className="flex gap-2 mt-5 justify-center flex-wrap">
              <button className={btnPrimary} onClick={()=>{ if(onTrack) onTrack(trackingId); else if(setView) setView("tracking"); }}><Search size={15}/> Track Shipment</button>
              <button className={btnGhost} onClick={()=>setShowLabel(!showLabel)}><Eye size={15}/> {showLabel?"Hide":"View"} Label</button>
              <button className={btnGhost} onClick={()=>{ setStep(1); setBooked(null); setShowLabel(false); }}><RotateCcw size={15}/> Book Another</button>
            </div>
          </Card>
          <div className="space-y-4">
            {showLabel && booked && (
              <div className="anim-in">
                <ShippingLabel shipment={booked}/>
                <div className="flex gap-2 mt-3">
                  <button className={btnPrimary+" flex-1 justify-center"} onClick={()=>printLabel(booked)}><Printer size={15}/> Print Label</button>
                  <button className={btnGhost+" flex-1 justify-center"} onClick={()=>toast("Label saved as PDF — "+trackingId+".pdf")}><Download size={15}/> Download PDF</button>
                </div>
              </div>
            )}
            <Card className="p-5">
              <h4 className="font-display font-bold text-[14px] text-[#302421] mb-2 flex items-center gap-2"><CalendarDays size={14} className="text-[#641E2B]"/> What happens next?</h4>
              <ol className="text-[12px] text-[#81736D] space-y-1.5 list-decimal list-inside">
                <li>Stick the printed label on the outer packaging.</li>
                <li>Courier arrives during your pickup window — keep the package ready.</li>
                <li>Track every scan live with your tracking ID.</li>
              </ol>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
