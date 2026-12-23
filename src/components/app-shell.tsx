"use client";
import { useCallback, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { AlertCircle, CheckCircle2, X } from "lucide-react";
import { api } from "@/lib/api-client";
import type { Company, Me } from "@/lib/types";
import { AppContext, isAdminRole, type AppState, type View } from "./app-context";
import { Sidebar, Topbar, viewsFor } from "./layout";
import { Overview } from "./views-overview";
import { ShipmentsView } from "./views-shipments";
import { BookView } from "./views-book";
import { BulkView } from "./views-bulk";
import { DispatchView } from "./views-dispatch";
import { SmartDispatchAutopilot, ReadinessEngine } from "./views-autopilot";
import { TrackingView } from "./views-tracking";
import { TrustProof } from "./views-trustproof";
import { DriverPortal } from "./views-driver";
import { DriversView } from "./views-drivers";
import { HubsView } from "./views-hub";
import { IntelligenceView, ReportsView } from "./views-reports";
import { ExceptionsView } from "./views-exceptions";
import { SettingsView } from "./views-settings";

const VIEWS: Record<View, React.ComponentType> = {
  overview: Overview, shipments: ShipmentsView, book: BookView, bulk: BulkView, dispatch: DispatchView,
  autopilot: SmartDispatchAutopilot, tracking: TrackingView, trustproof: TrustProof, portal: DriverPortal,
  drivers: DriversView, hubs: HubsView, intelligence: IntelligenceView, readiness: ReadinessEngine,
  exceptions: ExceptionsView, reports: ReportsView, settings: SettingsView,
};

// The current view lives in the URL hash, so refresh and the back button work.
const subscribe = (onChange: () => void) => {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
};

export function AppShell({ initial }: { initial: Me }) {
  const [me, setMe] = useState(initial);
  const [menuOpen, setMenuOpen] = useState(false);
  const [toastState, setToast] = useState<{ message: string; kind: "ok" | "error" } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const hash = useSyncExternalStore(subscribe, () => window.location.hash, () => "");

  const allowed = viewsFor(me.role);
  const [name, ...rest] = hash.slice(1).split("/");
  const view = (allowed as string[]).includes(name) ? (name as View) : allowed[0];
  const param = (() => { try { return decodeURIComponent(rest.join("/")); } catch { return ""; } })();

  const toast = useCallback((message: string, kind: "ok" | "error" = "ok") => {
    clearTimeout(timer.current);
    setToast({ message, kind });
    timer.current = setTimeout(() => setToast(null), kind === "error" ? 6000 : 3500);
  }, []);
  const go = useCallback((next: View, value?: string) => {
    window.location.hash = value ? `${next}/${encodeURIComponent(value)}` : next;
    window.scrollTo({ top: 0 });
  }, []);
  const refreshMe = useCallback(async () => {
    const { company } = await api<{ company: Company }>("/api/company");
    setMe((m) => ({ ...m, company }));
  }, []);

  const state = useMemo<AppState>(() => ({ me, isAdmin: isAdminRole(me.role), go, param, toast, refreshMe }), [me, go, param, toast, refreshMe]);
  const Current = VIEWS[view];

  return (
    <AppContext.Provider value={state}>
      <div className="flex min-h-screen bg-[#F8F3E9]">
        <Sidebar view={view} open={menuOpen} setOpen={setMenuOpen} />
        <div className="flex-1 min-w-0 flex flex-col">
          <Topbar view={view} setOpen={setMenuOpen} />
          <main className="flex-1 p-4 sm:p-6 lg:p-7 max-w-[1440px] w-full mx-auto">
            <Current key={`${view}/${param}`} />
            <footer className="mt-10 pt-5 border-t border-[#E8DED0] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#81736D] font-medium">
              <span suppressHydrationWarning>© {new Date().getFullYear()} ShipSmart 360 · Intelligent Logistics Management Platform</span>
              <span>{me.company.name}{me.company.city ? ` · ${me.company.city}` : ""}</span>
            </footer>
          </main>
        </div>
        {toastState && (
          <div role="status" className="fixed bottom-5 right-5 z-[60] bg-[#49131F] border border-[#B8757D]/45 text-[#F8F3E9] rounded-2xl shadow-[0_14px_34px_rgba(48,36,33,0.28)] px-4 py-3.5 flex items-center gap-3 max-w-sm anim-in">
            {toastState.kind === "ok" ? <CheckCircle2 size={18} className="text-[#9CD6B5] shrink-0" /> : <AlertCircle size={18} className="text-[#F2A6AD] shrink-0" />}
            <span className="text-[13px] font-medium leading-snug">{toastState.message}</span>
            <button aria-label="Dismiss" onClick={() => setToast(null)} className="text-[#E6C5C9] hover:text-[#FFFDF8] shrink-0 cursor-pointer"><X size={15} /></button>
          </div>
        )}
      </div>
    </AppContext.Provider>
  );
}
