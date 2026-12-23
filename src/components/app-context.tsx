"use client";
import { createContext, useContext } from "react";
import { ADMIN_ROLES } from "@/lib/data";
import type { Me } from "@/lib/types";

export type View = "overview"|"shipments"|"book"|"bulk"|"dispatch"|"autopilot"|"tracking"|"trustproof"|"portal"|"drivers"|"hubs"|"intelligence"|"readiness"|"exceptions"|"reports"|"settings";

export type AppState = {
  me: Me;
  isAdmin: boolean;
  /** Switch view, optionally with a tracking ID or search text. */
  go: (view: View, param?: string) => void;
  param: string;
  toast: (message: string, kind?: "ok" | "error") => void;
  refreshMe: () => Promise<void>;
};

export const AppContext = createContext<AppState | null>(null);

export function useApp() {
  const state = useContext(AppContext);
  if (!state) throw new Error("useApp must be used inside the app shell");
  return state;
}

export const isAdminRole = (role: Me["role"]) => ADMIN_ROLES.includes(role);
