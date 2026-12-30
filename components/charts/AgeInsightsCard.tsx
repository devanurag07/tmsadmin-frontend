"use client";

import { useTranslations } from "next-intl";

export interface AgeGroupInsight {
  key: "less_than_20" | "20_35" | "35_50" | "over_50";
  total: number;
  vto: number;
  skin: number;
  hair: number;
  male: number;
  female: number;
}

export interface AgeInsights {
  total: number;
  groups: AgeGroupInsight[];
}

const SERVICES = [
  { key: "vto", color: "#8b5cf6" },
  { key: "skin", color: "#06b6d4" },
  { key: "hair", color: "#f59e0b" },
] as const;

/** Customers per age group, each bar split by the service they used. */
export function AgeInsightsCard({ data, periodLabel }: { data: AgeInsights; periodLabel?: string }) {
  const t = useTranslations("ageInsights");
  const label = (key: AgeGroupInsight["key"]) =>
    key === "less_than_20" ? t("under20") : key === "over_50" ? t("over50") : key.replace("_", "–");
  const pct = (n: number) => (data.total > 0 ? Math.round((n / data.total) * 100) : 0);
  const largest = data.groups.reduce((a, b) => (b.total > a.total ? b : a), data.groups[0]);

  return (
    <div className="rounded-xl border bg-card p-6">
      <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 className="text-sm font-semibold">{t("title")}</h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {t("description")}
            {periodLabel ? ` · ${periodLabel}` : ""}
          </p>
        </div>
        {data.total > 0 && (
          <p className="text-sm font-medium">
            {t("largest", { group: label(largest.key), pct: pct(largest.total) })}
          </p>
        )}
      </div>

      {data.total === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">{t("none")}</p>
      ) : (
        <>
          <ul className="space-y-4">
            {data.groups.map((g) => (
              <li key={g.key}>
                <div className="mb-1 flex items-baseline justify-between gap-3 text-xs">
                  <span className="text-sm font-medium">{label(g.key)}</span>
                  <span className="text-muted-foreground">
                    {g.female > 0 || g.male > 0
                      ? `${t("female")} ${g.female.toLocaleString()} · ${t("male")} ${g.male.toLocaleString()} · `
                      : ""}
                    <span className="font-medium tabular-nums text-foreground">
                      {g.total.toLocaleString()} ({pct(g.total)}%)
                    </span>
                  </span>
                </div>
                <div className="flex h-2.5 overflow-hidden rounded-full bg-muted">
                  {SERVICES.map((s) => (
                    <div
                      key={s.key}
                      title={`${t(s.key)}: ${g[s.key].toLocaleString()}`}
                      style={{ width: `${(g[s.key] / data.total) * 100}%`, backgroundColor: s.color }}
                    />
                  ))}
                </div>
              </li>
            ))}
          </ul>
          <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
            {SERVICES.map((s) => (
              <li key={s.key} className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: s.color }} aria-hidden />
                {t(s.key)}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
