import { differenceInCalendarDays, subMonths } from "date-fns";

export type DateRangePreset =
  | "overall"
  | "today"
  | "week"
  | "month"
  | "last_month"
  | "custom";

export type ServiceFilter = "all" | "vto" | "skin" | "hair";

export interface SalonDashboardFilters {
  service: ServiceFilter;
  dateRange: DateRangePreset;
  startDate?: string;
  endDate?: string;
}

export const DEFAULT_SALON_FILTERS: SalonDashboardFilters = {
  service: "all",
  dateRange: "month",
};

export function salonFiltersToQuery(filters: SalonDashboardFilters): string {
  const params = new URLSearchParams();
  if (filters.service !== "all") params.set("service", filters.service);
  params.set("date_range", filters.dateRange);
  if (filters.dateRange === "custom" && filters.startDate) {
    params.set("start_date", filters.startDate);
  }
  if (filters.dateRange === "custom" && filters.endDate) {
    params.set("end_date", filters.endDate);
  }
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

/** Human-readable period label aligned with backend date_range parsing, in the current language. */
export function dateRangeDescription(
  filters: SalonDashboardFilters,
  t: (key: never, values?: never) => string,
  locale: string
): string {
  const today = new Date();
  const month = (d: Date) => d.toLocaleDateString(locale, { month: "short", year: "numeric" });
  const tr = (key: string, values?: Record<string, string | number>) =>
    t(`dashboardFilters.describe.${key}` as never, values as never);
  switch (filters.dateRange) {
    case "overall":
    case "today":
    case "week":
      return tr(filters.dateRange);
    case "last_month":
      return tr("last_month", { month: month(subMonths(today, 1)) });
    case "custom": {
      if (filters.startDate && filters.endDate) {
        const start = new Date(filters.startDate);
        const endDate = new Date(filters.endDate);
        return tr("custom", {
          start: start.toLocaleDateString(locale, { month: "short", day: "numeric" }),
          end: endDate.toLocaleDateString(locale, { month: "short", day: "numeric", year: "numeric" }),
          days: differenceInCalendarDays(endDate, start) + 1,
        });
      }
      return tr("customEmpty");
    }
    default:
      return tr("month", { month: month(today) });
  }
}
