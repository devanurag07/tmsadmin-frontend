"use client";

import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Eye, Palette, Search, Sun, Users } from "lucide-react";
import {
  ColorHarmonyData,
  ColorHarmonyResult,
  getColorHarmonyResults,
  I18nText,
} from "@/lib/api/color-harmony/color_harmony_api";

const UNDERTONES = ["warm", "cool", "neutral", "olive"] as const;

/** "deep_autumn" / "flux_ash_blonde" -> "Deep autumn" / "Ash blonde" */
const humanize = (key: string) => {
  const s = (key || "").replace(/^flux_/, "").replace(/[_-]+/g, " ").trim();
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : "";
};

const Swatch = ({ hex, title, size = "h-6 w-6" }: { hex: string; title?: string; size?: string }) => (
  <span
    title={title ?? hex}
    className={`inline-block shrink-0 rounded-full border border-black/10 ${size}`}
    style={{ backgroundColor: hex }}
  />
);

const ColorHarmonyPage = () => {
  const t = useTranslations();
  const locale = useLocale();
  const [data, setData] = useState<ColorHarmonyData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [disabled, setDisabled] = useState(false);
  const [selected, setSelected] = useState<ColorHarmonyResult | null>(null);
  const [filters, setFilters] = useState({ search: "", season: "all", fromDate: "", toDate: "" });

  /** The mirror's AI text in the admin's language, else English, else any. */
  const tx = useCallback(
    (text?: I18nText | null) => (text ? text[locale] || text.en || Object.values(text)[0] || "" : ""),
    [locale]
  );
  const undertoneLabel = (u: string) =>
    (UNDERTONES as readonly string[]).includes(u) ? t(`colorHarmony.undertones.${u as (typeof UNDERTONES)[number]}`) : humanize(u);
  const genderLabel = (g: string) => (g === "man" ? t("colorHarmony.man") : t("colorHarmony.woman"));

  const seasonNames = useMemo(() => {
    const names: Record<string, string> = {};
    data?.results.forEach((r) => {
      if (r.season && !names[r.season]) names[r.season] = tx(r.season_name) || humanize(r.season);
    });
    return names;
  }, [data, tx]);
  const seasonLabel = (key: string) => seasonNames[key] || humanize(key);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      const res = await getColorHarmonyResults({ from: filters.fromDate, to: filters.toDate });
      if (cancelled) return;
      if (res.success && res.data) {
        setData(res.data);
        setDisabled(false);
      } else if (res.status === 403) {
        setDisabled(true);
      } else {
        setError(t("colorHarmony.failedToLoad"));
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [filters.fromDate, filters.toDate, t]);

  const filtered = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return (data?.results ?? []).filter((r) => {
      if (filters.season !== "all" && r.season !== filters.season) return false;
      if (!q) return true;
      return [r.customer_name, r.customer_email, r.customer_phone, seasonLabel(r.season), r.undertone]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, filters.search, filters.season, seasonNames]);

  if (disabled) {
    return (
      <Card>
        <CardContent className="p-8 text-center text-sm text-muted-foreground">
          {t("colorHarmony.notEnabled")}
        </CardContent>
      </Card>
    );
  }

  const stats = data?.stats;
  const topSeason = stats && Object.keys(stats.seasons)[0];
  const topUndertone = stats && Object.keys(stats.undertones)[0];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-black sm:text-3xl">{t("colorHarmony.title")}</h1>
        <p className="text-muted-foreground">{t("colorHarmony.subtitle")}</p>
      </div>

      {error && (
        <Card>
          <CardContent className="p-4 text-sm text-red-600">{error}</CardContent>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t("colorHarmony.totalAnalyses")}</CardTitle>
            <Palette className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{loading ? "…" : stats?.total ?? 0}</div>
            <p className="text-xs text-muted-foreground">{t("colorHarmony.inSelectedPeriod")}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t("colorHarmony.topSeason")}</CardTitle>
            <Sun className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="truncate text-2xl font-bold">{topSeason ? seasonLabel(topSeason) : "—"}</div>
            <p className="text-xs text-muted-foreground">
              {topSeason ? t("colorHarmony.nCustomers", { count: stats!.seasons[topSeason] }) : ""}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t("colorHarmony.topUndertone")}</CardTitle>
            <Palette className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{topUndertone ? undertoneLabel(topUndertone) : "—"}</div>
            <p className="text-xs text-muted-foreground">
              {topUndertone ? t("colorHarmony.nCustomers", { count: stats!.undertones[topUndertone] }) : ""}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t("colorHarmony.womenMen")}</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats?.genders.woman ?? 0} / {stats?.genders.man ?? 0}
            </div>
            <p className="text-xs text-muted-foreground">{t("colorHarmony.customers")}</p>
          </CardContent>
        </Card>
      </div>

      {stats && Object.keys(stats.seasons).length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>{t("colorHarmony.seasonBreakdown")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {Object.entries(stats.seasons).map(([key, count]) => {
              const shown = Object.values(stats.seasons).reduce((a, b) => a + b, 0) || 1;
              return (
                <div key={key} className="flex items-center gap-3 text-sm">
                  <span className="w-40 shrink-0 truncate">{seasonLabel(key)}</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                    <div className="h-full rounded-full bg-primary" style={{ width: `${(count / shown) * 100}%` }} />
                  </div>
                  <span className="w-10 shrink-0 text-right font-mono">{count}</span>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>{t("colorHarmony.filters")}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid min-w-0 gap-4 sm:grid-cols-2 md:grid-cols-4">
            <div className="min-w-0 space-y-2">
              <Label htmlFor="ch-search">{t("colorHarmony.search")}</Label>
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  id="ch-search"
                  placeholder={t("colorHarmony.searchPlaceholder")}
                  value={filters.search}
                  onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
                  className="h-10 pl-10"
                />
              </div>
            </div>
            <div className="min-w-0 space-y-2">
              <Label>{t("colorHarmony.season")}</Label>
              <Select value={filters.season} onValueChange={(v) => setFilters((f) => ({ ...f, season: v }))}>
                <SelectTrigger className="h-10 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("colorHarmony.allSeasons")}</SelectItem>
                  {Object.keys(stats?.seasons ?? {}).map((key) => (
                    <SelectItem key={key} value={key}>
                      {seasonLabel(key)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="min-w-0 space-y-2">
              <Label htmlFor="ch-from">{t("colorHarmony.fromDate")}</Label>
              <Input
                id="ch-from"
                type="date"
                value={filters.fromDate}
                onChange={(e) => setFilters((f) => ({ ...f, fromDate: e.target.value }))}
                className="h-10"
              />
            </div>
            <div className="min-w-0 space-y-2">
              <Label htmlFor="ch-to">{t("colorHarmony.toDate")}</Label>
              <Input
                id="ch-to"
                type="date"
                value={filters.toDate}
                onChange={(e) => setFilters((f) => ({ ...f, toDate: e.target.value }))}
                className="h-10"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="min-w-0 overflow-hidden">
        <CardHeader>
          <CardTitle>{t("colorHarmony.results")}</CardTitle>
          <CardDescription>{t("colorHarmony.resultsDescription")}</CardDescription>
        </CardHeader>
        <CardContent className="min-w-0">
          {loading ? (
            <p className="py-12 text-center text-sm text-muted-foreground">{t("colorHarmony.loading")}</p>
          ) : filtered.length === 0 ? (
            <p className="py-12 text-center text-sm text-muted-foreground">{t("colorHarmony.noResults")}</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {filtered.map((r) => (
                <Card key={r.id}>
                  <CardContent className="space-y-3 p-4">
                    <div className="flex gap-3">
                      <div className="h-20 w-20 shrink-0 overflow-hidden rounded-md bg-muted">
                        {r.image && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={r.image} alt="" className="h-full w-full object-cover" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="truncate font-medium">{r.customer_name || t("colorHarmony.anonymous")}</div>
                        <div className="text-xs text-muted-foreground">
                          {new Date(r.created_at).toLocaleString(locale)}
                        </div>
                        <div className="flex flex-wrap gap-1">
                          <Badge>{seasonLabel(r.season)}</Badge>
                          {r.undertone && <Badge variant="outline">{undertoneLabel(r.undertone)}</Badge>}
                          <Badge variant="secondary">{genderLabel(r.gender)}</Badge>
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {r.wardrobe.map((c) => (
                        <Swatch key={c.hex + c.name} hex={c.hex} title={c.name} />
                      ))}
                    </div>
                    <Button variant="outline" size="sm" className="w-full" onClick={() => setSelected(r)}>
                      <Eye className="mr-2 h-4 w-4" /> {t("colorHarmony.viewDetails")}
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4">
          <div className="max-h-[min(90dvh,760px)] w-full max-w-5xl overflow-y-auto rounded-t-lg bg-white p-4 sm:rounded-lg sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="text-xl font-bold sm:text-2xl">{t("colorHarmony.details")}</h2>
              <Button variant="outline" onClick={() => setSelected(null)}>
                {t("colorHarmony.close")}
              </Button>
            </div>
            <div className="grid gap-6 md:grid-cols-[280px_1fr]">
              <div className="space-y-3">
                <div className="h-80 w-full overflow-hidden rounded-md bg-muted">
                  {selected.image && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={selected.image} alt="" className="h-full w-full object-cover" />
                  )}
                </div>
                <div className="space-y-1 text-sm">
                  <div className="font-medium">{selected.customer_name || t("colorHarmony.anonymous")}</div>
                  {selected.customer_email && <div className="text-muted-foreground">{selected.customer_email}</div>}
                  {selected.customer_phone && <div className="text-muted-foreground">{selected.customer_phone}</div>}
                  <div className="text-xs text-muted-foreground">
                    {new Date(selected.created_at).toLocaleString(locale)}
                  </div>
                </div>
              </div>

              <div className="space-y-5">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {[
                    [t("colorHarmony.season"), seasonLabel(selected.season)],
                    [t("colorHarmony.undertone"), undertoneLabel(selected.undertone)],
                    [t("colorHarmony.contrast"), humanize(selected.contrast)],
                    [t("colorHarmony.eyeColour"), selected.eye_colour],
                    [t("colorHarmony.hairColour"), selected.hair_colour],
                    [t("colorHarmony.gender"), genderLabel(selected.gender)],
                  ].map(([label, value]) => (
                    <div key={label} className="rounded-md border p-2">
                      <div className="text-xs text-muted-foreground">{label}</div>
                      <div className="font-medium">{value || "—"}</div>
                    </div>
                  ))}
                </div>

                {tx(selected.summary) && <p className="text-sm">{tx(selected.summary)}</p>}

                {selected.wardrobe.length > 0 && (
                  <section className="space-y-2">
                    <h3 className="font-semibold">{t("colorHarmony.palette")}</h3>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {selected.wardrobe.map((c) => (
                        <div key={c.hex + c.name} className="flex items-center gap-2 text-sm">
                          <Swatch hex={c.hex} size="h-8 w-8" />
                          <div className="min-w-0">
                            <div className="truncate">{c.name}</div>
                            <div className="font-mono text-xs text-muted-foreground">{c.hex}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                    {tx(selected.palette_reasoning) && (
                      <p className="text-sm text-muted-foreground">{tx(selected.palette_reasoning)}</p>
                    )}
                  </section>
                )}

                {selected.combinations.length > 0 && (
                  <section className="space-y-2">
                    <h3 className="font-semibold">{t("colorHarmony.combinations")}</h3>
                    <div className="flex flex-wrap gap-3">
                      {selected.combinations.map((c, i) => (
                        <div key={i} className="flex items-center gap-1 rounded-md border p-2">
                          <Swatch hex={c.dominant} size="h-8 w-8" />
                          {c.accents.map((a, j) => (
                            <Swatch key={j} hex={a} size="h-5 w-5" />
                          ))}
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {selected.hair_recs.length > 0 && (
                  <section className="space-y-2">
                    <h3 className="font-semibold">{t("colorHarmony.hairColourRecs")}</h3>
                    {selected.hair_recs.map((h, i) => (
                      <div key={i} className="rounded-md border p-2 text-sm">
                        <div className="font-medium">
                          {humanize(h.shade)}
                          {h.technique && <span className="text-muted-foreground"> · {humanize(h.technique)}</span>}
                        </div>
                        {tx(h.reason) && <div className="text-xs text-muted-foreground">{tx(h.reason)}</div>}
                      </div>
                    ))}
                  </section>
                )}

                {selected.makeup_recs.length > 0 && (
                  <section className="space-y-2">
                    <h3 className="font-semibold">{t("colorHarmony.makeupRecs")}</h3>
                    {selected.makeup_recs.map((m, i) => (
                      <div key={i} className="rounded-md border p-2 text-sm">
                        <div className="font-medium">{tx(m.name) || `#${i + 1}`}</div>
                        <div className="text-xs text-muted-foreground">
                          {t("colorHarmony.lip")}: {humanize(m.lip)} · {t("colorHarmony.eye")}: {humanize(m.eye)} ·{" "}
                          {t("colorHarmony.blush")}: {humanize(m.blush)}
                        </div>
                        {tx(m.reason) && <div className="text-xs text-muted-foreground">{tx(m.reason)}</div>}
                      </div>
                    ))}
                  </section>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ColorHarmonyPage;
