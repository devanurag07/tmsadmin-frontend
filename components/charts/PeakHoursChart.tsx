"use client";

import { useTranslations } from "next-intl";
import { serviceLabel } from "@/lib/i18n/service-label";
import { useMemo, useState } from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { PeakHourPoint, PeakHours } from "@/lib/api/salon/dashboard_api";

const SERVICE_SERIES: Record<string, { label: string; color: string }> = {
  vto: { label: "VTO", color: "#8b5cf6" },
  skin: { label: "Skin", color: "#06b6d4" },
  hair: { label: "Hair", color: "#10b981" },
};
const TOTAL_COLOR = "#6366f1";

function formatHour(hour: number): string {
  const h = ((hour % 24) + 24) % 24;
  const suffix = h < 12 ? "AM" : "PM";
  const twelve = h % 12 === 0 ? 12 : h % 12;
  return `${twelve} ${suffix}`;
}

const hourRange = (hour: number) =>
  `${formatHour(hour)} – ${formatHour(hour + 1)}`;

const PCT_PREFIX = "pct_";
const formatPct = (v: number) => `${v.toFixed(v > 0 && v < 10 ? 1 : 0)}%`;

/** A chart row: hour, raw counts, and each series' share of its own daily total. */
type PeakChartPoint = PeakHourPoint & Record<string, number | undefined>;

function toPercentPoints(
  points: PeakHourPoint[],
  keys: string[],
): PeakChartPoint[] {
  const totals = Object.fromEntries(
    keys.map((k) => [
      k,
      points.reduce(
        (sum, p) => sum + (Number(p[k as keyof PeakHourPoint]) || 0),
        0,
      ),
    ]),
  );
  return points.map((p) => {
    const row: PeakChartPoint = { ...p };
    for (const k of keys) {
      const count = Number(p[k as keyof PeakHourPoint]) || 0;
      row[PCT_PREFIX + k] = totals[k] ? (count / totals[k]) * 100 : 0;
    }
    return row;
  });
}

function PeakTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: {
    name?: string;
    value?: number;
    color?: string;
    dataKey?: string;
    payload?: PeakChartPoint;
  }[];
}) {
  const t = useTranslations();
  if (!active || !payload?.length) return null;
  const point = payload[0]?.payload;
  return (
    <div
      style={{
        borderRadius: 8,
        border: "1px solid var(--border)",
        boxShadow: "0 4px 6px -1px rgba(0,0,0,.08)",
        fontSize: 12,
        background: "var(--card)",
        padding: "8px 12px",
      }}
    >
      <p className="font-medium mb-1.5">{point ? hourRange(point.hour) : ""}</p>
      {payload.map((entry) => (
        <p key={entry.dataKey} className="flex items-center gap-2 text-xs">
          <span
            className="inline-block h-2 w-2 rounded-full"
            style={{ backgroundColor: entry.color }}
          />
          <span className="text-muted-foreground">{entry.name}:</span>
          <span className="font-medium tabular-nums">
            {formatPct(entry.value ?? 0)}
          </span>
          <span className="text-muted-foreground tabular-nums">
            {t("peakHoursChart.sessionsInParens", {
              count: (point?.[(entry.dataKey ?? "").replace(PCT_PREFIX, "")] ?? 0).toLocaleString(),
            })}
          </span>
        </p>
      ))}
    </div>
  );
}

interface PeakHoursChartProps {
  peakHours: PeakHours;
  /** Salons to offer in the picker, already ranked (e.g. by sessions). Omit for a single-salon view. */
  salons?: { id: number; name: string; city?: string }[];
  periodLabel: string;
}

export function PeakHoursChart({
  peakHours,
  salons = [],
  periodLabel,
}: PeakHoursChartProps) {
  const t = useTranslations();
  const [scope, setScope] = useState("all");

  const pickable = useMemo(
    () => salons.filter((s) => peakHours.by_salon[String(s.id)]),
    [salons, peakHours],
  );
  const selected = pickable.find((s) => String(s.id) === scope);
  const data = (selected && peakHours.by_salon[scope]) || peakHours.overall;

  const total = data.reduce((sum, p) => sum + p.total, 0);
  const peak = data.reduce(
    (best, p) => (p.total > best.total ? p : best),
    data[0],
  );
  const quietest = data.reduce(
    (low, p) => (p.total < low.total ? p : low),
    data[0],
  );
  const showServices = peakHours.services.length > 1;
  const chartData = useMemo(
    () => toPercentPoints(data, ["total", ...peakHours.services]),
    [data, peakHours.services],
  );

  const timezoneNote =
    peakHours.timezones.length > 1
      ? t("peakHoursChart.eachSalonLocalTime")
      : peakHours.timezones[0] === "Asia/Kolkata"
        ? t("peakHoursChart.ist")
        : (peakHours.timezones[0] ?? t("peakHoursChart.localTime"));

  return (
    <div className="rounded-xl border bg-card p-6">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 className="text-sm font-semibold">{t("peakHoursChart.peakHours")}</h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            {t("peakHoursChart.description", { period: periodLabel, timezone: timezoneNote })}
          </p>
        </div>
        {pickable.length > 1 && (
          <Select value={selected ? scope : "all"} onValueChange={setScope}>
            <SelectTrigger size="sm" className="w-full sm:w-[240px] text-xs">
              <SelectValue placeholder={t("peakHoursChart.allSalons")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all" className="text-xs">
                {t("peakHoursChart.allSalonsOverall")}
              </SelectItem>
              {pickable.map((s) => (
                <SelectItem key={s.id} value={String(s.id)} className="text-xs">
                  {s.name}
                  {s.city ? ` · ${s.city}` : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      {total > 0 ? (
        <>
          <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-lg bg-muted/40 px-3 py-2">
              <p className="text-[11px] text-muted-foreground">{t("peakHoursChart.busiestHour")}</p>
              <p className="text-sm font-semibold">{hourRange(peak.hour)}</p>
              <p className="text-[11px] text-muted-foreground tabular-nums">
                {t("peakHoursChart.shareOfSessions", { pct: formatPct((peak.total / total) * 100), count: peak.total.toLocaleString() })}
              </p>
            </div>
            <div className="rounded-lg bg-muted/40 px-3 py-2">
              <p className="text-[11px] text-muted-foreground">{t("peakHoursChart.quietestHour")}</p>
              <p className="text-sm font-semibold">
                {hourRange(quietest.hour)}
              </p>
              <p className="text-[11px] text-muted-foreground tabular-nums">
                {t("peakHoursChart.shareOfSessions", { pct: formatPct((quietest.total / total) * 100), count: quietest.total.toLocaleString() })}
              </p>
            </div>
            <div className="rounded-lg bg-muted/40 px-3 py-2">
              <p className="text-[11px] text-muted-foreground">
                {selected
                  ? selected.name
                  : pickable.length > 1
                    ? t("peakHoursChart.allSalons")
                    : t("peakHoursChart.total")}
              </p>
              <p className="text-sm font-semibold tabular-nums">
                {t("peakHoursChart.sessionsCount", { count: total.toLocaleString() })}
              </p>
              <p className="text-[11px] text-muted-foreground tabular-nums">
                {t("peakHoursChart.avgPerHour", { avg: (total / 24).toFixed(1), pct: formatPct(100 / 24) })}
              </p>
            </div>
          </div>
          <div style={{ height: 300 }} className="w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={chartData}
                margin={{ top: 5, right: 10, left: -10, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  className="stroke-muted/50"
                  vertical={false}
                />
                <XAxis
                  dataKey="hour"
                  tickFormatter={formatHour}
                  interval={2}
                  tick={{ fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                  className="text-muted-foreground"
                />
                <YAxis
                  tickFormatter={(v: number) => `${v}%`}
                  domain={[
                    0,
                    (max: number) => Math.max(5, Math.ceil(max / 5) * 5),
                  ]}
                  tick={{ fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                  className="text-muted-foreground"
                />
                <Tooltip content={<PeakTooltip />} />
                {showServices && (
                  <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                )}
                <Line
                  type="monotone"
                  dataKey={`${PCT_PREFIX}total`}
                  name={t("peakHoursChart.total")}
                  stroke={TOTAL_COLOR}
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{ r: 4, strokeWidth: 2 }}
                />
                {showServices &&
                  peakHours.services.map((svc) => (
                    <Line
                      key={svc}
                      type="monotone"
                      dataKey={PCT_PREFIX + svc}
                      name={serviceLabel(t, svc, SERVICE_SERIES[svc]?.label)}
                      stroke={SERVICE_SERIES[svc]?.color ?? "#94a3b8"}
                      strokeWidth={1.5}
                      strokeDasharray="4 3"
                      dot={false}
                      activeDot={{ r: 3 }}
                    />
                  ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </>
      ) : (
        <p className="py-16 text-center text-xs text-muted-foreground">
          {t("peakHoursChart.noSessionsInThisPeriod")}
        </p>
      )}
    </div>
  );
}
