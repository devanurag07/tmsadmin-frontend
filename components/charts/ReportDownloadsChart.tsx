"use client";

import { useTranslations } from "next-intl";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

export interface ReportDownloadSplit {
  total: number;
  downloaded: number;
  not_downloaded: number;
}

export interface ReportDownloads {
  skin: ReportDownloadSplit;
  hair: ReportDownloadSplit;
}

const NOT_DOWNLOADED_COLOR = "#d4d4d8";

function DownloadDonut({ title, split, color }: { title: string; split: ReportDownloadSplit; color: string }) {
  const t = useTranslations("reportDownloads");
  const pct = split.total > 0 ? Math.round((split.downloaded / split.total) * 100) : 0;
  const slices = [
    { key: "downloaded", name: t("downloaded"), value: split.downloaded, color },
    { key: "notDownloaded", name: t("notDownloaded"), value: split.not_downloaded, color: NOT_DOWNLOADED_COLOR },
  ];

  return (
    <div className="flex flex-col items-center">
      <h4 className="text-sm font-medium">{title}</h4>
      {split.total === 0 ? (
        <div className="flex h-[180px] items-center justify-center text-sm text-muted-foreground">{t("noAnalyses")}</div>
      ) : (
        <div className="relative h-[180px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={slices.filter((s) => s.value > 0)}
                dataKey="value"
                nameKey="name"
                innerRadius={52}
                outerRadius={78}
                paddingAngle={split.downloaded > 0 && split.not_downloaded > 0 ? 2 : 0}
                stroke="none"
                isAnimationActive={false}
              >
                {slices
                  .filter((s) => s.value > 0)
                  .map((s) => (
                    <Cell key={s.key} fill={s.color} />
                  ))}
              </Pie>
              <Tooltip formatter={(value: number, name: string) => [value.toLocaleString(), name]} />
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-2xl font-semibold">{pct}%</span>
            <span className="text-[11px] text-muted-foreground">{t("downloaded")}</span>
          </div>
        </div>
      )}
      <ul className="mt-2 w-full max-w-[220px] space-y-1 text-xs">
        {slices.map((s) => (
          <li key={s.key} className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: s.color }} aria-hidden />
              {s.name}
            </span>
            <span className="font-medium tabular-nums">{s.value.toLocaleString()}</span>
          </li>
        ))}
        <li className="flex items-center justify-between gap-3 border-t pt-1 text-muted-foreground">
          <span>{t("totalReports")}</span>
          <span className="font-medium tabular-nums">{split.total.toLocaleString()}</span>
        </li>
      </ul>
    </div>
  );
}

/** Pie charts: how many skin / hair analysis customers downloaded their report. */
export function ReportDownloadsChart({ data, periodLabel }: { data: ReportDownloads; periodLabel?: string }) {
  const t = useTranslations("reportDownloads");
  return (
    <div className="rounded-xl border bg-card p-6">
      <div className="mb-5">
        <h3 className="text-sm font-semibold">{t("title")}</h3>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {t("description")}
          {periodLabel ? ` · ${periodLabel}` : ""}
        </p>
      </div>
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <DownloadDonut title={t("skinAnalysis")} split={data.skin} color="#06b6d4" />
        <DownloadDonut title={t("hairAnalysis")} split={data.hair} color="#f59e0b" />
      </div>
    </div>
  );
}
