"use client";
import { useState, type FormEvent } from "react";
import { Building2, IndianRupee, Bell, Users, Plug, UserRound, CheckCircle2, XCircle, UserPlus, Trash2, LogOut } from "lucide-react";
import { api, useApi } from "@/lib/api-client";
import { authClient, restartApp, signOut } from "@/lib/auth-client";
import { INDIAN_STATES, ROLE_LABEL, SERVICES, formatDate, formatINR, type Role } from "@/lib/data";
import { quote } from "@/lib/pricing";
import { useApp } from "./app-context";
import { btnGhost, btnPrimary, Card, ErrorNote, Field, inputCls, PageHead, Spinner, td, th, theadRow } from "./ui";

type Tab = "company" | "rates" | "preferences" | "team" | "integrations" | "account";

/** Saves through /api/company and refreshes the signed-in company everywhere. */
function useSaveCompany() {
  const { refreshMe, toast } = useApp();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const save = async (body: unknown) => {
    setBusy(true); setError("");
    try {
      await api("/api/company", { method: "PATCH", body });
      await refreshMe();
      toast("Settings saved");
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  };
  return { busy, error, save };
}

export function SettingsView() {
  const { me, param, go } = useApp();
  const office = me.role !== "driver";
  const tabs: { id: Tab; label: string; icon: typeof Building2 }[] = [
    ...(office ? [
      { id: "company" as Tab, label: "Company", icon: Building2 }, { id: "rates" as Tab, label: "Rate Card", icon: IndianRupee },
      { id: "preferences" as Tab, label: "Notifications & Delivery", icon: Bell }, { id: "team" as Tab, label: "Team", icon: Users },
      { id: "integrations" as Tab, label: "Integrations", icon: Plug },
    ] : []),
    { id: "account", label: "My Account", icon: UserRound },
  ];
  const tab = tabs.find((t) => t.id === param)?.id ?? tabs[0].id;

  return (
    <div className="anim-in">
      <PageHead title="Settings" sub={office ? "Company, pricing, team and your account" : "Your account"} />
      <div className="flex gap-2 mb-5 overflow-x-auto pb-1">
        {tabs.map((t) => <button key={t.id} onClick={() => go("settings", t.id)} className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[12px] font-bold whitespace-nowrap cursor-pointer ${tab === t.id ? "bg-[#49131F] text-[#F8F3E9] shadow-sm" : "bg-[#FFFDF8] border border-[#E8DED0] text-[#81736D] hover:text-[#302421]"}`}><t.icon size={14} />{t.label}</button>)}
      </div>
      {tab === "company" && <CompanyTab />}
      {tab === "rates" && <RatesTab />}
      {tab === "preferences" && <PreferencesTab />}
      {tab === "team" && <TeamTab />}
      {tab === "integrations" && <IntegrationsTab />}
      {tab === "account" && <AccountTab />}
    </div>
  );
}

const AdminOnly = () => <p className="text-[12px] text-[#81736D]">Only owners and managers can change this.</p>;

function CompanyTab() {
  const { me, isAdmin } = useApp();
  const c = me.company;
  const { busy, error, save } = useSaveCompany();
  const [form, setForm] = useState({ name: c.name, gstin: c.gstin ?? "", phone: c.phone ?? "", supportEmail: c.supportEmail ?? "", address: c.address ?? "", city: c.city ?? "", state: c.state ?? "", pincode: c.pincode ?? "" });
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));
  return (
    <Card className="p-6 max-w-2xl">
      <h3 className="font-display font-bold text-[16px] mb-1">Company profile</h3>
      <p className="text-[12px] text-[#81736D] mb-4">Printed on labels and invoices, and used as the default sender.</p>
      <form className="grid sm:grid-cols-2 gap-3" onSubmit={(e) => { e.preventDefault(); void save({ profile: form }); }}>
        <fieldset disabled={!isAdmin} className="contents">
          <Field label="Company name" className="sm:col-span-2"><input className={inputCls} value={form.name} onChange={set("name")} required /></Field>
          <Field label="Phone"><input className={inputCls} value={form.phone} onChange={set("phone")} required /></Field>
          <Field label="Support email"><input className={inputCls} type="email" value={form.supportEmail} onChange={set("supportEmail")} /></Field>
          <Field label="GSTIN"><input className={inputCls + " uppercase"} value={form.gstin} onChange={set("gstin")} maxLength={15} /></Field>
          <Field label="PIN code"><input className={inputCls} value={form.pincode} onChange={set("pincode")} maxLength={6} required /></Field>
          <Field label="Address" className="sm:col-span-2"><input className={inputCls} value={form.address} onChange={set("address")} /></Field>
          <Field label="City"><input className={inputCls} value={form.city} onChange={set("city")} required /></Field>
          <Field label="State"><select className={inputCls} value={form.state} onChange={set("state")} required><option value="">Choose a state</option>{INDIAN_STATES.map((s) => <option key={s}>{s}</option>)}</select></Field>
        </fieldset>
        <ErrorNote message={error} className="sm:col-span-2" />
        <div className="sm:col-span-2">{isAdmin ? <button className={btnPrimary} disabled={busy}><CheckCircle2 size={15} /> {busy ? "Saving…" : "Save profile"}</button> : <AdminOnly />}</div>
      </form>
    </Card>
  );
}

function RatesTab() {
  const { me, isAdmin } = useApp();
  const card = me.company.rateCard;
  const { busy, error, save } = useSaveCompany();
  const [services, setServices] = useState(() => Object.fromEntries(SERVICES.map((s) => [s, { base: String(card.services[s].base), perKg: String(card.services[s].perKg), days: String(card.services[s].days) }])));
  const [extra, setExtra] = useState({ fuelPct: String(card.fuelPct), gstPct: String(card.gstPct), handlingPerPackage: String(card.handlingPerPackage), codFee: String(card.codFee) });
  const numbers = <T extends Record<string, string>>(o: T) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Number(v) || 0])) as Record<keyof T, number>;
  const draft = { services: Object.fromEntries(SERVICES.map((s) => [s, numbers(services[s])])) as typeof card.services, ...numbers(extra) };
  const example = quote(draft, { service: "Standard", actualWeight: 2, lengthCm: 30, widthCm: 20, heightCm: 15, numPackages: 1, paymentMode: "Prepaid" });

  return (
    <Card className="p-6 max-w-3xl">
      <h3 className="font-display font-bold text-[16px] mb-1">Rate card</h3>
      <p className="text-[12px] text-[#81736D] mb-4">The base price covers the first 0.5 kg; each further 0.5 kg costs half the per-kg rate. Chargeable weight is the larger of actual weight and size (L×W×H ÷ 5000). Changes apply to new bookings only.</p>
      <form onSubmit={(e: FormEvent) => { e.preventDefault(); void save({ rateCard: draft }); }}>
        <fieldset disabled={!isAdmin} className="space-y-4">
          <div className="overflow-x-auto"><table className="w-full text-[13px] min-w-[420px]">
            <thead><tr className={theadRow}>{["Service", "Base (₹)", "Per kg (₹)", "Delivery days"].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
            <tbody>{SERVICES.map((s) => (
              <tr key={s} className="border-b border-[#E8DED0]/60"><td className={td + " font-bold"}>{s}</td>
                {(["base", "perKg", "days"] as const).map((k) => <td key={k} className="px-2 py-2"><input aria-label={`${s} ${k}`} className={inputCls + " !py-2"} type="number" min={k === "days" ? 1 : 0} step={k === "days" ? 1 : 0.01} value={services[s][k]} onChange={(e) => setServices({ ...services, [s]: { ...services[s], [k]: e.target.value } })} required /></td>)}
              </tr>
            ))}</tbody>
          </table></div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {([["fuelPct", "Fuel surcharge %"], ["gstPct", "GST %"], ["handlingPerPackage", "Extra package (₹)"], ["codFee", "COD fee (₹)"]] as const).map(([k, label]) => (
              <Field key={k} label={label}><input className={inputCls} type="number" min="0" step="0.01" value={extra[k]} onChange={(e) => setExtra({ ...extra, [k]: e.target.value })} required /></Field>
            ))}
          </div>
        </fieldset>
        <p className="text-[12px] text-[#81736D] mt-4">Example: a 2 kg, 30×20×15 cm Standard parcel costs <strong className="text-[#302421]">{formatINR(example.totalPaise)}</strong>.</p>
        <ErrorNote message={error} className="mt-3" />
        <div className="mt-4">{isAdmin ? <button className={btnPrimary} disabled={busy}><CheckCircle2 size={15} /> {busy ? "Saving…" : "Save rates"}</button> : <AdminOnly />}</div>
      </form>
    </Card>
  );
}

function PreferencesTab() {
  const { me, isAdmin } = useApp();
  const { busy, error, save } = useSaveCompany();
  const [prefs, setPrefs] = useState(me.company.prefs);
  const items = [
    ["emailBookingConfirmation", "Booking confirmations", "Email sender and receiver when a shipment is booked."],
    ["emailStatusUpdates", "Delivery updates", "Email the receiver when a parcel is delivered or a delivery fails."],
    ["requireDeliveryOtp", "Delivery code", "Email the receiver a code when the parcel goes out, which the driver must enter."],
    ["requirePodPhoto", "Delivery photo", "Drivers must take a photo to complete a delivery."],
  ] as const;
  return (
    <Card className="p-6 max-w-2xl">
      <h3 className="font-display font-bold text-[16px] mb-4">Notifications and delivery rules</h3>
      <form onSubmit={(e) => { e.preventDefault(); void save({ prefs }); }} className="space-y-3">
        {items.map(([key, title, text]) => (
          <label key={key} className="flex gap-3 items-start border border-[#E8DED0] rounded-xl p-3.5 cursor-pointer">
            <input type="checkbox" className="mt-0.5 w-4 h-4 accent-[#641E2B]" checked={prefs[key]} disabled={!isAdmin} onChange={(e) => setPrefs({ ...prefs, [key]: e.target.checked })} />
            <span><span className="block text-[13px] font-bold">{title}</span><span className="block text-[12px] text-[#81736D]">{text}</span></span>
          </label>
        ))}
        <ErrorNote message={error} />
        {isAdmin ? <button className={btnPrimary} disabled={busy}><CheckCircle2 size={15} /> {busy ? "Saving…" : "Save preferences"}</button> : <AdminOnly />}
      </form>
    </Card>
  );
}

type Team = {
  members: { userId: string; role: Role; joinedAt: string; name: string; email: string }[];
  invites: { id: string; email: string; role: Role; expiresAt: string }[];
};

function TeamTab() {
  const { me, isAdmin, toast } = useApp();
  const { data, error, reload } = useApi<Team>("/api/team");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("staff");
  const [busy, setBusy] = useState(false);
  const owner = me.role === "owner";
  const act = async (work: () => Promise<unknown>, message: string) => {
    setBusy(true);
    try {
      await work();
      toast(message);
      reload();
      return true;
    } catch (e) {
      toast((e as Error).message, "error");
      return false;
    } finally {
      setBusy(false);
    }
  };
  const invite = async (e: FormEvent) => {
    e.preventDefault();
    await act(async () => {
      const r = await api<{ emailed: boolean }>("/api/team", { body: { email, role } });
      if (!r.emailed) throw new Error("Invitation saved, but the email couldn't be sent. Ask them to sign up with that address.");
      setEmail("");
    }, `Invitation sent to ${email}`);
    reload();
  };

  return (
    <div className="space-y-5 max-w-3xl">
      {isAdmin && (
        <Card className="p-6">
          <h3 className="font-display font-bold text-[16px] mb-3">Invite a teammate</h3>
          <form onSubmit={invite} className="flex flex-wrap gap-3 items-end">
            <Field label="Email" className="flex-1 min-w-[220px]"><input className={inputCls} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></Field>
            <Field label="Role"><select className={inputCls} value={role} onChange={(e) => setRole(e.target.value)}><option value="staff">{ROLE_LABEL.staff}</option><option value="driver">{ROLE_LABEL.driver}</option>{owner && <option value="manager">{ROLE_LABEL.manager}</option>}</select></Field>
            <button className={btnPrimary} disabled={busy}><UserPlus size={15} /> Send invite</button>
          </form>
        </Card>
      )}
      <ErrorNote message={error} onRetry={reload} />
      {!data ? !error && <Spinner /> : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto"><table className="w-full text-[13px] min-w-[520px]">
            <thead><tr className={theadRow}>{["Member", "Role", "Joined", ""].map((h, i) => <th key={i} className={th}>{h}</th>)}</tr></thead>
            <tbody>
              {data.members.map((m) => (
                <tr key={m.userId} className="border-b border-[#E8DED0]/60">
                  <td className={td}><div className="font-semibold">{m.name}{m.userId === me.user.id ? " (you)" : ""}</div><div className="text-[11px] text-[#81736D]">{m.email}</div></td>
                  <td className={td}>{owner && m.userId !== me.user.id
                    ? <select aria-label={`Role of ${m.name}`} className={inputCls + " !py-1.5 !w-auto"} value={m.role} disabled={busy} onChange={(e) => act(() => api(`/api/team/${m.userId}`, { method: "PATCH", body: { role: e.target.value } }), "Role updated")}>{(["owner", "manager", "staff", "driver"] as const).map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}</select>
                    : ROLE_LABEL[m.role]}</td>
                  <td className={td + " whitespace-nowrap"}>{formatDate(m.joinedAt)}</td>
                  <td className={td + " text-right"}>{owner && m.userId !== me.user.id && <button aria-label={`Remove ${m.name}`} className="p-1.5 text-[#A4232E] cursor-pointer" onClick={() => { if (confirm(`Remove ${m.name} from ${me.company.name}?`)) void act(() => api(`/api/team/${m.userId}`, { method: "DELETE" }), "Member removed"); }}><Trash2 size={15} /></button>}</td>
                </tr>
              ))}
              {data.invites.map((i) => (
                <tr key={i.id} className="border-b border-[#E8DED0]/60 text-[#81736D]">
                  <td className={td}>{i.email}<div className="text-[11px] font-bold text-[#9E5E16]">Invitation pending until {formatDate(i.expiresAt)}</div></td>
                  <td className={td}>{ROLE_LABEL[i.role]}</td><td className={td}>—</td>
                  <td className={td + " text-right"}>{isAdmin && <button className="text-[12px] font-bold text-[#A4232E] cursor-pointer" onClick={() => act(() => api(`/api/team/invites/${i.id}`, { method: "DELETE" }), "Invitation cancelled")}>Cancel</button>}</td>
                </tr>
              ))}
            </tbody>
          </table></div>
        </Card>
      )}
    </div>
  );
}

function IntegrationsTab() {
  const { me } = useApp();
  const items = [
    { name: "Email (SMTP)", on: me.integrations.email, text: "Sign-in codes, invitations, booking confirmations and delivery codes.", env: "SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, EMAIL_FROM" },
    { name: "Google sign-in", on: me.integrations.google, text: "Lets people sign in with a Google account. An emailed code is still required.", env: "GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET" },
    { name: "Courier tracking (Ship24)", on: me.integrations.courier, text: "Pulls status updates for India Post, Delhivery, Blue Dart and other couriers.", env: "SHIP24_API_KEY" },
  ];
  return (
    <div className="grid md:grid-cols-3 gap-4">
      {items.map((i) => (
        <Card key={i.name} className="p-5">
          <div className={`text-[11px] font-bold uppercase inline-flex items-center gap-1.5 ${i.on ? "text-[#256B45]" : "text-[#9E5E16]"}`}>{i.on ? <CheckCircle2 size={14} /> : <XCircle size={14} />}{i.on ? "Configured" : "Not configured"}</div>
          <div className="font-display font-bold text-[16px] mt-2">{i.name}</div>
          <p className="text-[12px] text-[#81736D] mt-1">{i.text}</p>
          {!i.on && <p className="text-[11px] mono text-[#81736D] mt-3 break-words">Server settings: {i.env}</p>}
        </Card>
      ))}
    </div>
  );
}

function AccountTab() {
  const { me, toast } = useApp();
  const [name, setName] = useState(me.user.name);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const saveName = async (e: FormEvent) => {
    e.preventDefault();
    const { error } = await authClient.updateUser({ name: name.trim() });
    if (error) toast(error.message || "Couldn't save your name", "error");
    else window.location.reload();
  };
  const changePassword = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setError("");
    const { error } = await authClient.changePassword({ currentPassword: current, newPassword: next, revokeOtherSessions: true });
    if (error) {
      setError(error.code === "CREDENTIAL_ACCOUNT_NOT_FOUND" ? "You sign in with Google. To add a password, sign out and use “Forgot password”." : error.message || "Couldn't change the password.");
      setBusy(false);
    } else restartApp();
  };
  const everywhere = async () => {
    const { error } = await authClient.revokeSessions();
    if (error) toast(error.message || "Couldn't sign out other devices", "error");
    else restartApp();
  };

  return (
    <div className="grid lg:grid-cols-2 gap-5 max-w-4xl items-start">
      <Card className="p-6">
        <h3 className="font-display font-bold text-[16px] mb-3">Profile</h3>
        <form onSubmit={saveName} className="space-y-3">
          <Field label="Name"><input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} required minLength={2} /></Field>
          <Field label="Email"><input className={inputCls} value={me.user.email} disabled /></Field>
          <div className="text-[12px] text-[#81736D]">Role: <strong>{ROLE_LABEL[me.role]}</strong> at {me.company.name}</div>
          <button className={btnPrimary} disabled={name.trim() === me.user.name}>Save name</button>
        </form>
      </Card>
      <Card className="p-6">
        <h3 className="font-display font-bold text-[16px] mb-1">Password and sessions</h3>
        <p className="text-[12px] text-[#81736D] mb-3">Changing your password signs out other devices and asks for a new sign-in code.</p>
        <form onSubmit={changePassword} className="space-y-3">
          <Field label="Current password"><input className={inputCls} type="password" value={current} onChange={(e) => setCurrent(e.target.value)} autoComplete="current-password" required /></Field>
          <Field label="New password"><input className={inputCls} type="password" value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" minLength={8} required /></Field>
          <ErrorNote message={error} />
          <button className={btnPrimary} disabled={busy}>Change password</button>
        </form>
        <div className="flex gap-2 flex-wrap mt-5 pt-4 border-t border-[#E8DED0]">
          <button className={btnGhost} onClick={signOut}><LogOut size={14} /> Sign out</button>
          <button className={btnGhost} onClick={everywhere}>Sign out of all devices</button>
        </div>
      </Card>
    </div>
  );
}
