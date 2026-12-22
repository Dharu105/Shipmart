import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
export const metadata: Metadata = { title: "ShipSmart 360 — Intelligent Logistics Management Platform", description: "Enterprise logistics platform connecting shippers, receivers, dispatchers, drivers, hub operators and operations managers." };
export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="en"><body className="bg-[#F8F3E9] text-[#302421] antialiased selection:bg-[#641E2B] selection:text-[#F8F3E9]">{children}</body></html>;
}
