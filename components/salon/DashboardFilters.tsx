"use client";

import { useTranslations } from "next-intl";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import {
  SalonDashboardFilters,
  DateRangePreset,
} from "@/lib/salon/filters";

interface DashboardFiltersProps {
  filters: SalonDashboardFilters;
  onChange: (next: SalonDashboardFilters) => void;
}

const DATE_RANGE_OPTIONS: { value: DateRangePreset; label: string }[] = [
  { value: "today", label: "Today" },
  { value: "week", label: "Last 7 days" },
  { value: "month", label: "This month" },
  { value: "last_month", label: "Last month" },
  { value: "overall", label: "Overall" },
  { value: "custom", label: "Custom" },
];

export function DashboardFilters({
  filters,
  onChange,
}: DashboardFiltersProps) {
  const t = useTranslations();
  const update = <K extends keyof SalonDashboardFilters>(
    key: K,
    value: SalonDashboardFilters[K]
  ) => onChange({ ...filters, [key]: value });

  return (
    <div className="rounded-xl border bg-card p-3 sm:p-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="space-y-1.5">
          <label className="text-[11px] font-medium text-muted-foreground">
            {t("dashboardFilters.period")}
          </label>
          <Select
            value={filters.dateRange}
            onValueChange={(v) => update("dateRange", v as DateRangePreset)}
          >
            <SelectTrigger className="w-[150px] h-9">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {DATE_RANGE_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {t(`dashboardFilters.presets.${opt.value}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {filters.dateRange === "custom" && (
          <>
            <div className="space-y-1.5">
              <label className="text-[11px] font-medium text-muted-foreground">
                {t("dashboardFilters.from")}
              </label>
              <Input
                type="date"
                value={filters.startDate ?? ""}
                onChange={(e) => update("startDate", e.target.value)}
                className="w-[150px] h-9"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[11px] font-medium text-muted-foreground">
                {t("dashboardFilters.to")}
              </label>
              <Input
                type="date"
                value={filters.endDate ?? ""}
                onChange={(e) => update("endDate", e.target.value)}
                className="w-[150px] h-9"
              />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
