"use client";
import { useState } from "react";
import { Search } from "lucide-react";
import { useApi } from "@/lib/api-client";
import type { ShipmentDetail, ShipmentList } from "@/lib/types";
import { btnPrimary, Card } from "./ui";

/** Finds a shipment by tracking ID or courier number and loads its full record. */
export function useShipmentByRef(ref: string, refreshMs?: number) {
  const wanted = ref.trim().toUpperCase();
  const list = useApi<ShipmentList>(wanted ? `/api/shipments?q=${encodeURIComponent(wanted)}&pageSize=10` : null);
  const match = list.data?.items.find((s) => s.trackingId === wanted || s.courierTrackingNumber?.toUpperCase() === wanted);
  const detail = useApi<ShipmentDetail>(match ? `/api/shipments/${match.id}` : null, { refreshMs });
  return {
    detail: detail.data,
    error: list.error || detail.error,
    notFound: !!list.data && !match,
    loading: !!wanted && !list.error && !detail.error && !detail.data && !(list.data && !match),
    reload: () => { list.reload(); detail.reload(); },
  };
}

export function RefSearch({ initial, onSearch, placeholder, action, children }: { initial: string; onSearch: (ref: string) => void; placeholder: string; action: string; children?: React.ReactNode }) {
  const [query, setQuery] = useState(initial);
  return (
    <Card className="p-5 mb-5 border-2 !border-[#641E2B]/25">
      <form className="flex flex-wrap items-center gap-3" onSubmit={(e) => { e.preventDefault(); if (query.trim()) onSearch(query.trim()); }}>
        <div className="relative flex-1 min-w-[240px]">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#81736D]" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={placeholder} aria-label="Tracking ID"
            className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#F8F3E9] border border-[#E8DED0] focus:bg-[#FFFFFF] focus:border-[#641E2B] focus:ring-2 focus:ring-[#641E2B]/15 text-[14px] font-semibold text-[#302421] placeholder:text-[#81736D]/75 mono transition-all" />
        </div>
        <button className={btnPrimary + " !px-6 !py-3"}>{action}</button>
      </form>
      {children}
    </Card>
  );
}
