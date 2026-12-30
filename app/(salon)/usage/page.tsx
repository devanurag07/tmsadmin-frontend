"use client";

import { useLocale, useTranslations } from "next-intl";
import { useApiMessage } from "@/lib/i18n/use-api-message";
import { useState } from "react";
import dynamic from "next/dynamic";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { ServiceTabsList, ServiceTabsTrigger } from "@/components/ui/service-tabs";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/layout/PageHeader";
import { LoadingState, ErrorState } from "@/components/layout/LoadingState";
import { AgeInsightsCard } from "@/components/charts/AgeInsightsCard";
import { StatCard } from "@/components/kpi/StatCard";
import { DashboardFilters } from "@/components/salon/DashboardFilters";
import { VtoSection } from "@/components/salon/VtoSection";
import { ServiceTrendsSection } from "@/components/salon/ServiceTrendsSection";
import { ServiceAnalysisSection } from "@/components/salon/ServiceAnalysisSection";
import { StylistConsultationsTable } from "@/components/salon/StylistConsultationsTable";
import { useSalonDashboard } from "@/hooks/useSalonDashboard";
import {
  DEFAULT_SALON_FILTERS,
  SalonDashboardFilters,
  dateRangeDescription,
} from "@/lib/salon/filters";
import { Activity, MapPin, Scissors, Sparkles, Users, Waves, Zap } from "lucide-react";

// Recharts loads after the KPIs render.
const PeakHoursChart = dynamic(
  () => import("@/components/charts/PeakHoursChart").then((m) => m.PeakHoursChart),
  { ssr: false, loading: () => <div className="rounded-xl border bg-card h-[420px] animate-pulse" /> }
);

const ReportDownloadsChart = dynamic(
  () => import("@/components/charts/ReportDownloadsChart").then((m) => m.ReportDownloadsChart),
  { ssr: false, loading: () => <div className="rounded-xl border bg-card h-[320px] animate-pulse" /> }
);

export default function UsagePage() {
  const t = useTranslations();
  const apiMessage = useApiMessage();
  const locale = useLocale();
  const [filters, setFilters] = useState<SalonDashboardFilters>(DEFAULT_SALON_FILTERS);
  // One request: the backend already returns VTO monthly trends over the salon's
  // whole lifetime, independent of the date filter.
  const { data, loading, error, reload } = useSalonDashboard(filters);

  if (loading && !data) return <LoadingState message={t("usage.loadingSalonDashboard")} />;
  if (error && !data) return <ErrorState message={apiMessage(error, "apiMessages.failedToLoadDashboard")} onRetry={reload} />;
  if (!data) return <ErrorState message={t("usage.noDashboardDataAvailable")} onRetry={reload} />;

  const { salon, summary, virtual_tryon, skin_analysis, hair_analysis } = data;

  return (
    <div className="space-y-6 w-full">
      <PageHeader
        title={salon.name}
        description={
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3 w-3" />
              {salon.city ? `${salon.city}, ${salon.state}` : salon.state || "—"} {t("usage.code")} {salon.code}
            </span>
            <Badge variant={salon.is_active ? "default" : "secondary"} className="text-xs">
              {salon.is_active ? t("usage.active") : t("usage.inactive")}
            </Badge>
          </span>
        }
        icon={Activity}
      />

      <DashboardFilters filters={filters} onChange={setFilters} />

      <p className="text-xs text-muted-foreground -mt-2">
        {t("usage.showingDataFor")} <span className="font-medium text-foreground">{dateRangeDescription(filters, t, locale)}</span>
      </p>

      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2">
        <StatCard label={t("usage.totalCustomers")} value={summary.total_customers} icon={Users} accent="#6366f1" />
        <StatCard label={t("usage.totalSessions")} value={summary.total_sessions} icon={Zap} accent="#8b5cf6" />
      </div>

      {data.stylist_consultations && data.stylist_consultations.length > 0 ? (
        <StylistConsultationsTable rows={data.stylist_consultations} />
      ) : null}

      <ServiceTrendsSection
        vto={virtual_tryon}
        createdAt={salon.created_at}
        salonTrend={data.monthly_trend}
      />

      {data.peak_hours && (
        <PeakHoursChart peakHours={data.peak_hours} periodLabel={dateRangeDescription(filters, t, locale)} />
      )}

      {data.age_insights && (
        <AgeInsightsCard data={data.age_insights} periodLabel={dateRangeDescription(filters, t, locale)} />
      )}

      {data.report_downloads && (
        <ReportDownloadsChart data={data.report_downloads} periodLabel={dateRangeDescription(filters, t, locale)} />
      )}

      <Tabs defaultValue="vto" className="space-y-6">
        <ServiceTabsList>
          <ServiceTabsTrigger value="vto">
            <Scissors />
            {t("usage.virtualTryOn")}
          </ServiceTabsTrigger>
          <ServiceTabsTrigger value="skin">
            <Sparkles />
            {t("usage.skinAnalysis")}
          </ServiceTabsTrigger>
          <ServiceTabsTrigger value="hair">
            <Waves />
            {t("usage.hairAnalysis")}
          </ServiceTabsTrigger>
        </ServiceTabsList>

        <TabsContent value="vto" className="space-y-6">
          <VtoSection vto={virtual_tryon} createdAt={salon.created_at} />
        </TabsContent>

        <TabsContent value="skin" className="space-y-6">
          <ServiceAnalysisSection
            analysis={skin_analysis}
            accent="#06b6d4"
            kind="skin"
            monthlyTrend={data.monthly_trend}
          />
        </TabsContent>

        <TabsContent value="hair" className="space-y-6">
          <ServiceAnalysisSection
            analysis={hair_analysis}
            accent="#f59e0b"
            kind="hair"
            monthlyTrend={data.monthly_trend}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
