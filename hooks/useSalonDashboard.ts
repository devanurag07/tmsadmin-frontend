"use client";

import { useEffect, useState, useCallback } from "react";
import {
  SalonDashboard,
  fetchSalonDashboard,
} from "@/lib/api/salon/dashboard_api";
import { SalonDashboardFilters, salonFiltersToQuery } from "@/lib/salon/filters";

interface State {
  data: SalonDashboard | null;
  loading: boolean;
  error: string | null;
  reload: () => void;
}

// Last dashboard per login + filters, so revisiting a page repaints instantly
// while a fresh copy loads in the background. Keyed by the access token so a
// different salon logging in on the same tab never sees another salon's data.
const dashboardCache = new Map<string, SalonDashboard>();

function cacheKey(filters: SalonDashboardFilters): string {
  let token = "";
  try {
    token = localStorage.getItem("access-tmsadmin") ?? "";
  } catch {
    // Storage unavailable (server render, privacy mode): key on filters only.
  }
  return `${token.slice(-24)}|${salonFiltersToQuery(filters)}`;
}

export function useSalonDashboard(filters: SalonDashboardFilters): State {
  const [data, setData] = useState<SalonDashboard | null>(
    () => dashboardCache.get(cacheKey(filters)) ?? null
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);

  const reload = useCallback(() => setNonce((n) => n + 1), []);

  useEffect(() => {
    let cancelled = false;
    const key = cacheKey(filters);
    const cached = dashboardCache.get(key);
    if (cached) setData(cached);
    setLoading(true);
    fetchSalonDashboard(filters)
      .then((d) => {
        if (cancelled) return;
        dashboardCache.set(key, d);
        setData(d);
        setError(null);
      })
      .catch((e) => {
        if (cancelled) return;
        // Keep showing cached numbers if we have them; otherwise surface the error.
        if (!cached) setData(null);
        console.error("Failed to load dashboard:", e);
        setError("Failed to load dashboard"); // translated by useApiMessage at display
      })
      .finally(() => {
        if (cancelled) return;
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.dateRange, filters.service, filters.startDate, filters.endDate, nonce]);

  return { data, loading, error, reload };
}
