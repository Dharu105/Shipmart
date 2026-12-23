"use client";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { Ship, Mail, ShieldCheck, Building2, UserPlus, LogOut, Database } from "lucide-react";
import { api } from "@/lib/api-client";
import { authClient, restartApp, signOut } from "@/lib/auth-client";
import { INDIAN_STATES, ROLE_LABEL, type Role } from "@/lib/data";
import { btnGhost, btnPrimary, ErrorNote, Field, inputCls } from "./ui";

export function AuthFrame({title,sub,children}:{title:string;sub:React.ReactNode;children:React.ReactNode}){
  return (
    <div className="min-h-screen grid lg:grid-cols-[1.05fr_1fr] bg-[#F8F3E9]">
      <aside className="hidden lg:flex flex-col justify-between bg-gradient-to-br from-[#49131F] via-[#591725] to-[#641E2B] text-[#F8F3E9] p-12">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#641E2B] border border-[#B8757D]/45 flex items-center justify-center"><Ship size={23}/></div>
          <div className="font-display font-bold text-[22px]">ShipSmart <span className="text-[#D9A1A8]">360</span></div>
        </div>
        <div>
          <h2 className="font-display text-[34px] font-bold leading-tight max-w-md">Book, dispatch and prove every delivery.</h2>
          <ul className="mt-6 space-y-3 text-[14px] text-[#F8F3E9]/85">
            {["Bookings priced from your own rate card","Driver portal with signature, photo and delivery code","Hub scanning, bags and manifests","Tamper-evident history for every parcel"].map(t=>(
              <li key={t} className="flex items-center gap-2.5"><ShieldCheck size={16} className="text-[#D9A1A8]"/>{t}</li>
            ))}
          </ul>
        </div>
        <div className="text-[12px] text-[#E6D6D0]/70">Every sign-in is confirmed with a code sent to your email.</div>
      </aside>
      <main className="flex items-center justify-center p-5 sm:p-10">
        <div className="w-full max-w-md anim-in">
          <div className="lg:hidden flex items-center gap-2.5 mb-6 text-[#49131F]"><Ship size={22}/><span className="font-display font-bold text-[20px]">ShipSmart 360</span></div>
          <h1 className="font-display text-[26px] font-bold text-[#302421]">{title}</h1>
          <p className="text-[13px] text-[#81736D] mt-1.5 mb-6">{sub}</p>
          {children}
        </div>
      </main>
    </div>
  );
}

const OAUTH_ERRORS: Record<string,string> = {
  account_not_linked: "An account with this email is waiting to be verified. Sign in with your password, or use “Forgot password”.",
  unable_to_link_account: "Google couldn't be linked to this account. Sign in with your password instead.",
  access_denied: "Google sign-in was cancelled.",
};

export function AuthScreen({google,emailReady,oauthError}:{google:boolean;emailReady:boolean;oauthError?:string}){
  const [mode,setMode]=useState<"signin"|"signup"|"forgot">("signin");
  const [name,setName]=useState("");
  const [email,setEmail]=useState("");
  const [password,setPassword]=useState("");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState(oauthError ? OAUTH_ERRORS[oauthError] ?? "Sign-in didn't complete. Please try again." : "");
  const [notice,setNotice]=useState("");

  const change=(m:typeof mode)=>{ setMode(m); setError(""); setNotice(""); };

  const submit=async(e:FormEvent)=>{
    e.preventDefault();
    setBusy(true); setError(""); setNotice("");
    const result = mode==="signin" ? await authClient.signIn.email({email,password})
      : mode==="signup" ? await authClient.signUp.email({name:name.trim(),email,password})
      : await authClient.requestPasswordReset({email,redirectTo:"/reset-password"});
    if(result.error){
      setError(result.error.status===429 ? "Too many attempts. Wait a minute and try again."
        : result.error.code==="USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL" || result.error.code==="USER_ALREADY_EXISTS" ? "An account with this email already exists. Sign in, or use “Forgot password”."
        : result.error.message || "That didn't work. Please try again.");
      setBusy(false);
    } else if(mode==="forgot"){
      setNotice("If an account exists for that email, a reset link is on its way.");
      setBusy(false);
    } else {
      restartApp();
    }
  };

  const withGoogle=async()=>{
    setBusy(true); setError("");
    const {error}=await authClient.signIn.social({provider:"google",callbackURL:"/",errorCallbackURL:"/"});
    if(error){ setError(error.message||"Google sign-in failed."); setBusy(false); }
  };

  const copy = {
    signin: {title:"Sign in",sub:"Welcome back. We'll email you a code to confirm it's you.",cta:"Continue"},
    signup: {title:"Create your account",sub:"Sign up, confirm your email with a code, then set up your company.",cta:"Create account"},
    forgot: {title:"Reset your password",sub:"We'll email you a link to choose a new one.",cta:"Send reset link"},
  }[mode];

  return (
    <AuthFrame title={copy.title} sub={copy.sub}>
      {!emailReady && <ErrorNote className="mb-4" message="Email isn't configured on this server yet, so codes can't be delivered."/>}
      {google && mode!=="forgot" && (
        <>
          <button type="button" onClick={withGoogle} disabled={busy} className={btnGhost+" w-full justify-center !py-3"}>
            <svg width="16" height="16" viewBox="0 0 48 48" aria-hidden><path fill="#4285F4" d="M45 24.5c0-1.6-.1-2.7-.4-3.9H24v7.3h12.1c-.2 1.8-1.6 4.6-4.5 6.4l6.9 5.4C42.700 35.9 45 30.700 45 24.500z"/><path fill="#34A853" d="M24 46c5.9 0 10.9-2 14.5-5.3l-6.9-5.4c-1.8 1.3-4.3 2.2-7.6 2.2-5.8 0-10.700-3.8-12.5-9.1l-7.1 5.5C8 41 15.400 46 24 46z"/><path fill="#FBBC05" d="M11.500 28.400c-.5-1.4-.7-2.900-.7-4.400s.3-3 .7-4.400l-7.1-5.500C2.900 17 2 20.400 2 24s.9 7 2.4 9.900l7.1-5.500z"/><path fill="#EA4335" d="M24 10.500c4.100 0 6.900 1.800 8.500 3.300l6.2-6C34.900 4.300 29.900 2 24 2 15.400 2 8 7 4.400 14.100l7.1 5.500C13.300 14.300 18.200 10.500 24 10.500z"/></svg>
            Continue with Google
          </button>
          <div className="flex items-center gap-3 my-4 text-[11px] font-bold uppercase tracking-widest text-[#81736D]"><span className="h-px flex-1 bg-[#E8DED0]"/>or<span className="h-px flex-1 bg-[#E8DED0]"/></div>
        </>
      )}
      <form onSubmit={submit} className="space-y-3.5">
        {mode==="signup" && <Field label="Full name"><input className={inputCls} value={name} onChange={e=>setName(e.target.value)} autoComplete="name" required minLength={2}/></Field>}
        <Field label="Email"><input className={inputCls} type="email" value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email" required/></Field>
        {mode!=="forgot" && <Field label="Password" hint={mode==="signup"?"At least 8 characters":undefined}><input className={inputCls} type="password" value={password} onChange={e=>setPassword(e.target.value)} autoComplete={mode==="signup"?"new-password":"current-password"} required minLength={8}/></Field>}
        <ErrorNote message={error}/>
        {notice && <div className="bg-[#E7F3EC] text-[#256B45] rounded-xl px-3.5 py-3 text-[13px] font-medium flex gap-2"><Mail size={16} className="shrink-0"/>{notice}</div>}
        <button type="submit" disabled={busy} className={btnPrimary+" w-full justify-center !py-3"}>{busy?"Please wait…":copy.cta}</button>
      </form>
      <div className="mt-5 text-[13px] text-[#81736D] flex flex-wrap justify-between gap-2">
        {mode==="signin" ? (
          <>
            <button type="button" className="font-semibold hover:text-[#49131F] cursor-pointer" onClick={()=>change("forgot")}>Forgot password?</button>
            <span>New here? <button type="button" className="font-bold text-[#641E2B] cursor-pointer" onClick={()=>change("signup")}>Create an account</button></span>
          </>
        ) : (
          <button type="button" className="font-bold text-[#641E2B] cursor-pointer" onClick={()=>change("signin")}>Back to sign in</button>
        )}
      </div>
    </AuthFrame>
  );
}

export function OtpScreen({email}:{email:string}){
  const [code,setCode]=useState("");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  const [wait,setWait]=useState(0);

  const send=useCallback((auto:boolean)=>
    api<{sent?:boolean;retryAfter?:number;verified?:boolean}>("/api/otp/send",{body:{auto}}).then(r=>{
      if(r.verified) return window.location.reload();
      setError("");
      setWait(r.retryAfter??0);
      if(!auto) setNotice(r.sent?"A new code is on its way.":"A code was just sent. Check your inbox.");
    }).catch((e:Error)=>{ setNotice(""); setError(e.message); }),[]);

  useEffect(()=>{ void send(true); },[send]);
  useEffect(()=>{ if(wait<=0) return; const t=setTimeout(()=>setWait(w=>w-1),1000); return ()=>clearTimeout(t); },[wait]);

  const submit=async(e:FormEvent)=>{
    e.preventDefault();
    setBusy(true); setError(""); setNotice("");
    try{
      await api("/api/otp/verify",{body:{code}});
      restartApp();
    }catch(err){
      setError((err as Error).message); setCode(""); setBusy(false);
    }
  };

  return (
    <AuthFrame title="Check your email" sub={<>Enter the 6-digit code we sent to <strong className="text-[#302421]">{email}</strong>.</>}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Sign-in code">
          <input className={inputCls+" mono !text-[26px] !py-3.5 text-center tracking-[0.5em]"} value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,"").slice(0,6))} inputMode="numeric" autoComplete="one-time-code" autoFocus required/>
        </Field>
        <ErrorNote message={error}/>
        {notice && <div className="bg-[#E7F3EC] text-[#256B45] rounded-xl px-3.5 py-3 text-[13px] font-medium">{notice}</div>}
        <button type="submit" disabled={busy||code.length!==6} className={btnPrimary+" w-full justify-center !py-3"}>{busy?"Checking…":"Verify and continue"}</button>
      </form>
      <div className="mt-5 flex flex-wrap justify-between gap-2 text-[13px]">
        <button type="button" disabled={wait>0} onClick={()=>send(false)} className="font-bold text-[#641E2B] disabled:text-[#81736D] cursor-pointer disabled:cursor-default">{wait>0?`Resend code in ${wait}s`:"Resend code"}</button>
        <button type="button" onClick={signOut} className="font-semibold text-[#81736D] hover:text-[#49131F] inline-flex items-center gap-1.5 cursor-pointer"><LogOut size={13}/> Use another account</button>
      </div>
    </AuthFrame>
  );
}

export function Onboarding({email,invites}:{email:string;invites:{id:string;companyName:string;role:string}[]}){
  const [creating,setCreating]=useState(invites.length===0);
  const [form,setForm]=useState({name:"",gstin:"",phone:"",address:"",city:"",state:"",pincode:""});
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const set=(k:keyof typeof form)=>(e:{target:{value:string}})=>setForm(f=>({...f,[k]:e.target.value}));

  const post=async(body:unknown)=>{
    setBusy(true); setError("");
    try{ await api("/api/onboarding",{body}); restartApp(); }
    catch(e){ setError((e as Error).message); setBusy(false); }
  };

  return (
    <AuthFrame title={creating?"Set up your company":"You've been invited"} sub={creating?"Your shipments, drivers and hubs are visible only to your company's team.":`Invitations for ${email}`}>
      <ErrorNote message={error} className="mb-4"/>
      {!creating ? (
        <div className="space-y-3">
          {invites.map(i=>(
            <div key={i.id} className="bg-[#FFFDF8] border border-[#E8DED0] rounded-2xl p-4 flex items-center gap-3">
              <Building2 size={20} className="text-[#641E2B]"/>
              <div className="flex-1 min-w-0"><div className="font-bold text-[14px] truncate">{i.companyName}</div><div className="text-[12px] text-[#81736D]">{ROLE_LABEL[i.role as Role]??i.role}</div></div>
              <button disabled={busy} className={btnPrimary} onClick={()=>post({inviteId:i.id})}><UserPlus size={14}/> Join</button>
            </div>
          ))}
          <button type="button" className={btnGhost+" w-full justify-center"} onClick={()=>setCreating(true)}>Create a different company instead</button>
        </div>
      ) : (
        <form className="grid grid-cols-2 gap-3" onSubmit={e=>{e.preventDefault(); void post({company:form});}}>
          <Field label="Company name" className="col-span-2"><input className={inputCls} value={form.name} onChange={set("name")} required autoComplete="organization"/></Field>
          <Field label="Phone"><input className={inputCls} value={form.phone} onChange={set("phone")} inputMode="tel" placeholder="98765 43210" required/></Field>
          <Field label="GSTIN (optional)"><input className={inputCls+" uppercase"} value={form.gstin} onChange={set("gstin")} maxLength={15}/></Field>
          <Field label="Address" className="col-span-2"><input className={inputCls} value={form.address} onChange={set("address")} autoComplete="street-address"/></Field>
          <Field label="City"><input className={inputCls} value={form.city} onChange={set("city")} required/></Field>
          <Field label="PIN code"><input className={inputCls} value={form.pincode} onChange={set("pincode")} inputMode="numeric" maxLength={6} required/></Field>
          <Field label="State" className="col-span-2">
            <select className={inputCls} value={form.state} onChange={set("state")} required><option value="">Choose a state</option>{INDIAN_STATES.map(s=><option key={s}>{s}</option>)}</select>
          </Field>
          <button type="submit" disabled={busy} className={btnPrimary+" col-span-2 justify-center !py-3"}>{busy?"Creating…":"Create company"}</button>
          {invites.length>0 && <button type="button" className="col-span-2 text-[13px] font-bold text-[#641E2B] cursor-pointer" onClick={()=>setCreating(false)}>Back to invitations</button>}
        </form>
      )}
      <button type="button" onClick={signOut} className="mt-5 text-[13px] font-semibold text-[#81736D] hover:text-[#49131F] inline-flex items-center gap-1.5 cursor-pointer"><LogOut size={13}/> Sign out</button>
    </AuthFrame>
  );
}

export function ResetPasswordForm({token,invalid}:{token?:string;invalid:boolean}){
  const [password,setPassword]=useState("");
  const [confirm,setConfirm]=useState("");
  const [state,setState]=useState<"idle"|"busy"|"done">("idle");
  const [error,setError]=useState("");

  const submit=async(e:FormEvent)=>{
    e.preventDefault();
    if(password!==confirm) return setError("The two passwords don't match.");
    setState("busy"); setError("");
    const {error}=await authClient.resetPassword({newPassword:password,token});
    if(error){ setError(error.message||"The link may have expired."); setState("idle"); }
    else setState("done");
  };

  return (
    <AuthFrame title="Choose a new password" sub="You'll be signed out on all devices.">
      {invalid||!token ? (
        <><ErrorNote message="This reset link is invalid or has expired. Request a new one."/><Link href="/" className={btnPrimary+" mt-4"}>Back to sign in</Link></>
      ) : state==="done" ? (
        <><div className="bg-[#E7F3EC] text-[#256B45] rounded-xl px-3.5 py-3 text-[13px] font-medium">Your password has been changed.</div><Link href="/" className={btnPrimary+" mt-4"}>Sign in</Link></>
      ) : (
        <form onSubmit={submit} className="space-y-3.5">
          <Field label="New password" hint="At least 8 characters"><input className={inputCls} type="password" value={password} onChange={e=>setPassword(e.target.value)} autoComplete="new-password" minLength={8} required/></Field>
          <Field label="Repeat new password"><input className={inputCls} type="password" value={confirm} onChange={e=>setConfirm(e.target.value)} autoComplete="new-password" minLength={8} required/></Field>
          <ErrorNote message={error}/>
          <button type="submit" disabled={state==="busy"} className={btnPrimary+" w-full justify-center !py-3"}>{state==="busy"?"Saving…":"Save password"}</button>
        </form>
      )}
    </AuthFrame>
  );
}

export function SetupScreen({problems}:{problems:string[]}){
  return (
    <AuthFrame title="Setup needed" sub="The app can't start until the server is configured.">
      <ul className="space-y-2">
        {problems.map(p=><li key={p} className="bg-[#FFFDF8] border border-[#E8DED0] rounded-xl px-3.5 py-3 text-[13px] flex gap-2.5"><Database size={16} className="text-[#641E2B] shrink-0 mt-0.5"/>{p}</li>)}
      </ul>
      <p className="text-[12px] text-[#81736D] mt-4">See the README in the repository for each setting.</p>
    </AuthFrame>
  );
}
