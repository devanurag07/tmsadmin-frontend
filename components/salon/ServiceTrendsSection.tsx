"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { TrendChart } from "@/components/charts/TrendChart";
import { SERVICE_TREND_SERIES } from "@/components/kpi/ServiceMetricRow";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  CHART_MONTH_OPTIONS,
  ChartMonthOption,
  fillVtoLifetimeRange,
  prepareVtoMonthlyTrend,
  toVtoTrendPoints,
  withSkinHairTrend,
} from "@/lib/charts/vtoTrend";
import type { SalonDashboard, VtoAnalytics } from "@/lib/api/salon/dashboard_api";

interface ServiceTrendsSectionProps {
  /** Lifetime VTO analytics (falls back to the filtered one while loading). */
  vto: VtoAnalytics;
  createdAt: string;
  /** Salon-level monthly trend; supplies the skin / hair lines. */
  salonTrend?: SalonDashboard["monthly_trend"];
}

/** Services by Customer / Usage trend charts across VTO, skin and hair. */
export function ServiceTrendsSection({ vto, createdAt, salonTrend }: ServiceTrendsSectionProps) {
  const t = useTranslations();
  const [serviceChartMonths, setServiceChartMonths] = useState<ChartMonthOption>(6);
  const created = new Date(createdAt);
  // Unprojected lifetime trends; prepareVtoMonthlyTrend slices and projects them.
  const usageTrend = withSkinHairTrend(
    fillVtoLifetimeRange(toVtoTrendPoints(vto.monthly_trend), created, new Date(), false),
    salonTrend
  );
  const customerTrend = vto.monthly_customer_trend
    ? withSkinHairTrend(
        fillVtoLifetimeRange(
          toVtoTrendPoints(vto.monthly_customer_trend),
          created,
          new Date(),
          false
        ),
        salonTrend
      )
    : null;
  const serviceRangeLabel = `last ${serviceChartMonths} month${serviceChartMonths > 1 ? "s" : ""}`;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-sm font-semibold">{t("serviceTrendsSection.serviceTrends")}</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            {serviceChartMonths === 1
              ? t("serviceTrendsSection.actualCountsForTheCurrentMonth")
              : t("serviceTrendsSection.multiMonthViewProjectsCurrentMonth")}
          </p>
        </div>
        <ToggleGroup
          type="single"
          variant="outline"
          size="sm"
          value={String(serviceChartMonths)}
          onValueChange={(v) => {
            if (v) setServiceChartMonths(Number(v) as ChartMonthOption);
          }}
        >
          {CHART_MONTH_OPTIONS.map((m) => (
            <ToggleGroupItem key={m} value={String(m)} className="text-xs px-3">
              {m}M
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        {customerTrend && (
          <TrendChart
            key={`service-customers-${serviceChartMonths}`}
            chartKey={serviceChartMonths}
            title={t("serviceTrendsSection.servicesByCustomer")}
            description={t("serviceTrendsSection.uniqueCustomers", { range: serviceRangeLabel })}
            data={prepareVtoMonthlyTrend(customerTrend, serviceChartMonths)}
            series={SERVICE_TREND_SERIES}
          />
        )}
        <TrendChart
          key={`service-usage-${serviceChartMonths}`}
          chartKey={serviceChartMonths}
          title={t("serviceTrendsSection.servicesByUsage")}
          description={t("serviceTrendsSection.everyTryOn", { range: serviceRangeLabel })}
          data={prepareVtoMonthlyTrend(usageTrend, serviceChartMonths)}
          series={SERVICE_TREND_SERIES}
        />
      </div>
    </div>
  );
}
