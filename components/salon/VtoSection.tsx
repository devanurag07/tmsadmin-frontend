"use client";

import { useLocale, useTranslations } from "next-intl";
import { TrendChart } from "@/components/charts/TrendChart";
import { ServiceMetricRow } from "@/components/kpi/ServiceMetricRow";
import { BarChartCard } from "@/components/charts/BarChartCard";
import {
  fillVtoLifetimeRange,
  toVtoTrendPoints,
} from "@/lib/charts/vtoTrend";
import type { VtoAnalytics } from "@/lib/api/salon/dashboard_api";

interface VtoSectionProps {
  vto: VtoAnalytics;
  createdAt: string;
  /** When provided, the trend is fetched across the salon lifetime regardless
   * of the active date filter — pass the lifetime VTO object here. */
  lifetimeVto?: VtoAnalytics | null;
}

function chartRows(items: { name: string; count: number }[] | undefined) {
  const merged = new Map<string, { name: string; count: number }>();
  for (const item of items ?? []) {
    const key = item.name.trim().toLowerCase();
    if (!key) continue;
    const existing = merged.get(key);
    if (existing) {
      existing.count += item.count;
    } else {
      merged.set(key, { name: item.name.trim(), count: item.count });
    }
  }
  return [...merged.values()].sort((a, b) => b.count - a.count);
}

function TopBeardAndMakeup({ vto }: { vto: VtoAnalytics }) {
  const t = useTranslations();
  const byType = vto.top_makeup_by_type;

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <BarChartCard
        title={t("vtoSection.topBeardStyles")}
        data={chartRows(vto.top_beards)}
        color="#f59e0b"
        emptyMessage={t("vtoSection.noBeardTrialsYet")}
      />
      <BarChartCard
        title={t("vtoSection.topLipstick")}
        data={chartRows(byType?.lipstick)}
        color="#f43f5e"
        emptyMessage={t("vtoSection.noLipstickTrialsYet")}
      />
      <BarChartCard
        title={t("vtoSection.topBlush")}
        data={chartRows(byType?.blush)}
        color="#fb7185"
        emptyMessage={t("vtoSection.noBlushTrialsYet")}
      />
      <BarChartCard
        title={t("vtoSection.topEyeshadow")}
        data={chartRows(byType?.eyeshadow)}
        color="#e11d48"
        emptyMessage={t("vtoSection.noEyeshadowTrialsYet")}
      />
      <BarChartCard
        title={t("vtoSection.topEyeliner")}
        description={t("vtoSection.rankedByColourMostTriedStyle")}
        data={(byType?.eyeliner ?? []).map((h) => ({ name: h.name, count: h.count }))}
        color="#334155"
        emptyMessage={t("vtoSection.noEyelinerTrialsYet")}
      />
      <BarChartCard
        title={t("vtoSection.topEyeLenses")}
        data={chartRows(byType?.lenses)}
        color="#0ea5e9"
        emptyMessage={t("vtoSection.noEyeLensTrialsYet")}
      />
      <BarChartCard
        title={t("vtoSection.topBridalLooks")}
        data={chartRows(byType?.bridal)}
        color="#c026d3"
        emptyMessage={t("vtoSection.noBridalMakeupTrialsYet")}
      />
    </div>
  );
}

function sumCounts(items: { name: string; count: number }[] | undefined): number {
  return (items ?? []).reduce((sum, row) => sum + (row.count || 0), 0);
}

/** Prefer API bridal total; fall back to ranked bridal looks when the API
 * still rolls bridal into makeup (older backends). */
function bridalAndMakeupTotals(vto: VtoAnalytics): {
  bridal: number;
  makeup: number;
} {
  const bridalLooks = sumCounts(vto.top_makeup_by_type?.bridal);
  const apiBridal = vto.total_bridal_trials ?? 0;
  const apiMakeup = vto.total_makeup_trials ?? 0;

  if (apiBridal > 0) {
    return { bridal: apiBridal, makeup: apiMakeup };
  }
  if (bridalLooks > 0) {
    return {
      bridal: bridalLooks,
      makeup: Math.max(0, apiMakeup - bridalLooks),
    };
  }
  return { bridal: 0, makeup: apiMakeup };
}

export function VtoSection({ vto, createdAt, lifetimeVto }: VtoSectionProps) {
  const t = useTranslations();
  const locale = useLocale();
  const created = new Date(createdAt);
  const trendSource = lifetimeVto ?? vto;
  const trend = fillVtoLifetimeRange(
    toVtoTrendPoints(trendSource.monthly_trend),
    created
  );
  const { bridal: bridalTotal, makeup: makeupTotal } = bridalAndMakeupTotals(vto);
  const trendHasBridal = trend.some((point) => (point.bridal ?? 0) > 0);
  const bridalTrendPending = bridalTotal > 0 && !trendHasBridal;
  const usageByService = vto.usage_by_service ?? {
    hairstyle: vto.total_hairstyle_trials,
    haircolor: vto.total_haircolor_trials,
    beard: vto.total_beard_trials,
    makeup: makeupTotal,
    bridal: bridalTotal,
  };


  return (
    <div className="space-y-6">
      <ServiceMetricRow
        title={t("vtoSection.servicesByCustomer")}
        subtitle={t("vtoSection.eachCustomerCountsOncePerService")}
        values={vto.customers_by_service}
      />
      <ServiceMetricRow
        title={t("vtoSection.servicesByUsage")}
        subtitle={t("vtoSection.everyTryOnCountedAvgUses")}
        values={usageByService}
        subValues={vto.avg_usage_by_service}
        formatSub={(v) => t("vtoSection.avgPerCustomer", { value: v.toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) })}
      />

      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border bg-card p-4">
          <p className="text-[11px] text-muted-foreground">{t("vtoSection.distinctCustomers")}</p>
          <p className="text-lg font-bold mt-1">{vto.distinct_customers.toLocaleString()}</p>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <p className="text-[11px] text-muted-foreground">{t("vtoSection.trialsCustomer")}</p>
          <p className="text-lg font-bold mt-1">{vto.sessions_per_customer_avg}</p>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <p className="text-[11px] text-muted-foreground">{t("vtoSection.repeatUsers")}</p>
          <p className="text-lg font-bold mt-1">{vto.repeat_users.toLocaleString()}</p>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <p className="text-[11px] text-muted-foreground">{t("vtoSection.newUsers")}</p>
          <p className="text-lg font-bold mt-1">{vto.new_users.toLocaleString()}</p>
        </div>
      </div>

      <TrendChart
        title={t("vtoSection.virtualTryOnMonthlyTrend")}
        description={t("vtoSection.sinceHistory", { since: created.toLocaleDateString(locale, { month: "short", year: "numeric" }) })}
        data={trend}
        series={[
          { key: "hairstyle", color: "#8b5cf6", label: "Hairstyle" },
          { key: "haircolor", color: "#ec4899", label: "Haircolor" },
          { key: "beard", color: "#f59e0b", label: "Beard" },
          { key: "makeup", color: "#f43f5e", label: "Makeup Try-On" },
          { key: "bridal", color: "#c026d3", label: "Bridal Makeup" },
        ]}
      />
      {bridalTrendPending && (
        <p className="text-xs text-muted-foreground -mt-4">
          {t("vtoSection.bridalLooksAreCountedInThe")}
        </p>
      )}

      {/* Styles and colours split by gender; falls back to the mixed list on older backends. */}
      {vto.top_hairstyles_by_gender ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <BarChartCard
            title={`${t("vtoSection.topHairstyles")} · ${t("services.male")}`}
            description={t("vtoSection.mostPopularStylesTried")}
            data={chartRows(vto.top_hairstyles_by_gender.male)}
            color="#3b82f6"
            emptyMessage={t("vtoSection.noHairstyleTrialsYet")}
          />
          <BarChartCard
            title={`${t("vtoSection.topHairstyles")} · ${t("services.female")}`}
            description={t("vtoSection.mostPopularStylesTried")}
            data={chartRows(vto.top_hairstyles_by_gender.female)}
            color="#ec4899"
            emptyMessage={t("vtoSection.noHairstyleTrialsYet")}
          />
        </div>
      ) : (
        <BarChartCard
          title={t("vtoSection.topHairstyles")}
          description={t("vtoSection.mostPopularStylesTried")}
          data={chartRows(vto.top_hairstyles)}
          emptyMessage={t("vtoSection.noHairstyleTrialsYet")}
        />
      )}

      {vto.top_haircolors_by_gender ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <BarChartCard
            title={`${t("vtoSection.topHaircolors")} · ${t("services.male")}`}
            description={t("vtoSection.mostPopularColorsTried")}
            data={chartRows(vto.top_haircolors_by_gender.male)}
            color="#3b82f6"
            emptyMessage={t("vtoSection.noHaircolorTrialsYet")}
          />
          <BarChartCard
            title={`${t("vtoSection.topHaircolors")} · ${t("services.female")}`}
            description={t("vtoSection.mostPopularColorsTried")}
            data={chartRows(vto.top_haircolors_by_gender.female)}
            color="#ec4899"
            emptyMessage={t("vtoSection.noHaircolorTrialsYet")}
          />
        </div>
      ) : (
        <BarChartCard
          title={t("vtoSection.topHaircolors")}
          description={t("vtoSection.mostPopularColorsTried")}
          data={chartRows(vto.top_haircolors)}
          color="#ec4899"
          emptyMessage={t("vtoSection.noHaircolorTrialsYet")}
        />
      )}

      <TopBeardAndMakeup vto={vto} />
    </div>
  );
}
