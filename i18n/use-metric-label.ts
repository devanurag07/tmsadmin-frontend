"use client";

import { useTranslations } from "next-intl";

/**
 * Display label for an analysis metric name from the API ("dark_circles", "Dark Circles", "hair_density").
 * Uses messages under `metrics.` when present, otherwise humanizes the code.
 */
export function useMetricLabel() {
  const t = useTranslations("metrics");
  return (name: string) => {
    const key = name.trim().toLowerCase().replace(/[\s-]+/g, "_");
    if (t.has(key as never)) return t(key as never);
    const words = name.replace(/_/g, " ").trim();
    return words.charAt(0).toUpperCase() + words.slice(1);
  };
}
