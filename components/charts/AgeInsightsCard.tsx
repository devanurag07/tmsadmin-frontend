"use client";

import { useTranslations } from "next-intl";

export interface AgeGroupInsight {
  key: "less_than_20" | "20_35" | "35_50" | "over_50";
  total: number;
  male: number;
  female: number;
}

export interface AgeInsights {
  total: number;
  groups: AgeGroupInsight[];
}

/** Each age group's share of all customers, whatever service they used. */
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
                <div
                  className="rounded-full bg-violet-500"
                  style={{ width: `${(g.total / data.total) * 100}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
