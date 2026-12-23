"use client";
import { useCallback, useEffect, useState } from "react";

export async function api<T = unknown>(url: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  const hasBody = options.body !== undefined;
  const res = await fetch(url, {
    method: options.method ?? (hasBody ? "POST" : "GET"),
    headers: hasBody ? { "Content-Type": "application/json" } : undefined,
    body: hasBody ? JSON.stringify(options.body) : undefined,
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    // The session ended or needs a new code: reload to show the right screen.
    if (res.status === 401) window.location.reload();
    throw new Error(data?.error || `The request failed (${res.status}).`);
  }
  return data as T;
}

/**
 * Loads JSON from `url` (null = nothing yet). `reload()` refetches in the background.
 * With `keepPrevious`, old results stay on screen while a new URL loads (search, paging).
 */
export function useApi<T>(url: string | null, { refreshMs, keepPrevious }: { refreshMs?: number; keepPrevious?: boolean } = {}) {
  const [tick, setTick] = useState(0);
  const [state, setState] = useState<{ url: string | null; tick: number; data?: T; error?: string }>({ url: null, tick: -1 });

  useEffect(() => {
    if (!url) return;
    let live = true;
    api<T>(url).then(
      (data) => { if (live) setState({ url, tick, data }); },
      (e: Error) => { if (live) setState((s) => ({ url, tick, data: s.url === url ? s.data : undefined, error: e.message })); },
    );
    return () => { live = false; };
  }, [url, tick]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  useEffect(() => {
    if (!refreshMs) return;
    const id = setInterval(reload, refreshMs);
    return () => clearInterval(id);
  }, [refreshMs, reload]);

  const current = state.url === url;
  return {
    data: url && (current || keepPrevious) ? state.data : undefined,
    error: current ? state.error : undefined,
    loading: !!url && (!current || state.tick !== tick),
    reload,
  };
}
