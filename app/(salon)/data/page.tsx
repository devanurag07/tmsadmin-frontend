"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Contact,
  Image as ImageIcon,
  Layers,
  Phone,
  RefreshCw,
  Search,
  Star,
  Users,
} from "lucide-react";
import { ApiResult, getSalonSessions, SalonSession } from "@/lib/api/salon/sessions_api";
import {
  vtoResultLabel,
  vtoResultService,
  vtoResultValue,
  VtoResultService,
} from "@/lib/analytics/vtoResultLabel";
import { useTranslatedTexts } from "@/lib/i18n/use-translated-texts";
import { useLocale, useTranslations } from "next-intl";
import { useApiMessage } from "@/lib/i18n/use-api-message";

const formatDateTime = (dateString: string | null, locale?: string): string => {
  if (!dateString) return "-";
  const d = new Date(dateString);
  if (Number.isNaN(d.getTime())) return String(dateString);
  return d.toLocaleString(locale, { dateStyle: "medium", timeStyle: "short" });
};

const formatTime = (dateString: string, locale?: string): string => {
  const d = new Date(dateString);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit" });
};

type SortOrder = "newest" | "oldest";
type ServiceFilter = "all" | VtoResultService;

const SERVICES: VtoResultService[] = [
  "hairstyle",
  "haircolor",
  "beard",
  "makeup",
  "bridal",
  "clothing",
];

/** Badge colours per service, so a customer's mix of try-ons reads at a glance. */
const SERVICE_STYLES: Record<VtoResultService, string> = {
  hairstyle: "bg-sky-100 text-sky-800",
  haircolor: "bg-amber-100 text-amber-800",
  beard: "bg-stone-200 text-stone-800",
  makeup: "bg-rose-100 text-rose-800",
  bridal: "bg-fuchsia-100 text-fuchsia-800",
  clothing: "bg-emerald-100 text-emerald-800",
};

/** Customers rendered per "Show more" step. */
const PAGE_SIZE = 20;
/** Result thumbnails on a collapsed customer row. */
const MAX_THUMBS = 5;

const average = (values: number[]): number | null =>
  values.length ? values.reduce((a, b) => a + b, 0) / values.length : null;

/** Base photo of the session; without one (older sessions), the first try-on
 * image, flagged so the UI can say it isn't the customer's original photo. */
const baseImageOf = (s: SalonSession): { src: string | null; isFallback: boolean } => {
  if (s.customer_image) return { src: s.customer_image, isFallback: false };
  const first = [...s.results]
    .filter((r) => r.output_url)
    .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())[0];
  return { src: first?.output_url ?? null, isFallback: !!first };
};

const resultRating = (r: ApiResult) => average(r.ratings.map((x) => x.rating));

/** Image that falls back to a placeholder icon when its URL fails to load. */
const SafeImg = ({ src, alt, className }: { src: string; alt: string; className?: string }) => {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div className="flex h-full w-full items-center justify-center" title={alt}>
        <ImageIcon className="h-5 w-5 text-muted-foreground" />
      </div>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} className={className} onError={() => setFailed(true)} />;
};

const Rating = ({ value }: { value: number | null }) =>
  value === null ? null : (
    <span className="inline-flex items-center gap-1 text-xs font-medium">
      <Star className="h-3.5 w-3.5 fill-yellow-400 text-yellow-400" />
      {value.toFixed(1)}
    </span>
  );

const StatCard = ({
  label,
  value,
  hint,
  icon: Icon,
}: {
  label: string;
  value: string | number;
  hint: string;
  icon: typeof Users;
}) => (
  <Card>
    <CardContent className="flex items-start justify-between gap-3 p-4">
      <div className="min-w-0">
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
        <p className="mt-1 text-2xl font-bold tabular-nums">{value}</p>
        <p className="mt-0.5 truncate text-[11px] text-muted-foreground">{hint}</p>
      </div>
      <div className="rounded-md bg-primary/10 p-2 text-primary">
        <Icon className="h-4 w-4" />
      </div>
    </CardContent>
  </Card>
);

const DataPage = () => {
  const [sessions, setSessions] = useState<SalonSession[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [sortOrder, setSortOrder] = useState<SortOrder>("newest");
  const [search, setSearch] = useState("");
  const [fromDate, setFromDate] = useState<string>("");
  const [toDate, setToDate] = useState<string>("");
  const [service, setService] = useState<ServiceFilter>("all");
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [expanded, setExpanded] = useState<Set<number>>(new Set());
  /** Before/after viewer: the customer and the index of the result shown. */
  const [compare, setCompare] = useState<{ session: SalonSession; results: ApiResult[]; index: number } | null>(null);
  const t = useTranslations();
  const locale = useLocale();
  const apiMessage = useApiMessage();

  const fetchSessions = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await getSalonSessions();
      if (res.success && res.data) {
        setSessions(res.data);
      } else {
        setError(apiMessage(res.message, "toasts.failedToFetchSessions"));
      }
    } catch (e) {
      setError(t("toasts.failedToFetchSessions"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSessions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Back to the first page whenever the list changes shape
  useEffect(() => setVisible(PAGE_SIZE), [search, fromDate, toDate, service, sortOrder]);

  // A session is one customer at the mirror; only those who tried something on are listed.
  const customers = useMemo(() => sessions.filter((s) => s.results.length > 0), [sessions]);

  const metrics = useMemo(() => {
    const tryOns = customers.reduce((sum, s) => sum + s.results.filter((r) => r.is_ready).length, 0);
    const contacts = customers.filter((s) => s.customer_name?.trim() || s.customer_phone).length;
    return {
      customers: customers.length,
      tryOns,
      perCustomer: customers.length ? (tryOns / customers.length).toFixed(1) : "0",
      contacts,
    };
  }, [customers]);

  // Catalogue names in result labels: translated for display (search still matches the source).
  const tr = useTranslatedTexts(sessions.flatMap((s) => s.results.map((r) => vtoResultValue(r, t))));

  const resultsFor = useCallback(
    (s: SalonSession) =>
      service === "all" ? s.results : s.results.filter((r) => vtoResultService(r) === service),
    [service]
  );

  /** Filtered by search and dates only: drives the per-service counts on the chips. */
  const searched = useMemo(() => {
    const q = search.trim().toLowerCase();
    const qDigits = q.replace(/\s+/g, "");
    const fromMs = fromDate ? new Date(`${fromDate}T00:00:00`).getTime() : null;
    const toMs = toDate ? new Date(`${toDate}T23:59:59.999`).getTime() : null;

    return customers.filter((s) => {
      const ts = new Date(s.created_at).getTime();
      if (!Number.isNaN(ts)) {
        if (fromMs !== null && ts < fromMs) return false;
        if (toMs !== null && ts > toMs) return false;
      }
      if (!q) return true;
      return (
        String(s.id).includes(q) ||
        !!s.customer_name?.toLowerCase().includes(q) ||
        !!s.customer_phone?.replace(/\s+/g, "").includes(qDigits) ||
        s.results.some(
          (r) => r.request_id.toLowerCase().includes(q) || vtoResultLabel(r, t).toLowerCase().includes(q)
        )
      );
    });
  }, [customers, search, fromDate, toDate, t]);

  const serviceCounts = useMemo(() => {
    const counts = Object.fromEntries(SERVICES.map((k) => [k, 0])) as Record<VtoResultService, number>;
    searched.forEach((s) => {
      new Set(s.results.map(vtoResultService)).forEach((k) => (counts[k] += 1));
    });
    return counts;
  }, [searched]);

  const filteredSessions = useMemo(() => {
    const dir = sortOrder === "newest" ? -1 : 1;
    return searched
      .filter((s) => resultsFor(s).length > 0)
      .sort((a, b) => (new Date(a.created_at).getTime() - new Date(b.created_at).getTime()) * dir);
  }, [searched, resultsFor, sortOrder]);

  const toggle = (id: number) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const step = useCallback(
    (delta: number) =>
      setCompare((c) =>
        c ? { ...c, index: (c.index + delta + c.results.length) % c.results.length } : c
      ),
    []
  );

  useEffect(() => {
    if (!compare) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [compare, step]);

  const hasFilters = !!(search || fromDate || toDate || service !== "all");

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[300px]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4" />
          <p className="text-muted-foreground">{t("vto.loading")}</p>
        </div>
      </div>
    );
  }

  const current = compare ? compare.results[compare.index] : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-black sm:text-3xl">{t("nav.vtoData")}</h1>
          <p className="text-muted-foreground">{t("vto.subtitle")}</p>
        </div>
        <Button variant="outline" size="sm" onClick={fetchSessions}>
          <RefreshCw className="h-4 w-4 mr-2" /> {t("common.refresh")}
        </Button>
      </div>

      {error && (
        <Card className="border-destructive/30">
          <CardContent className="p-4 text-sm text-destructive">{error}</CardContent>
        </Card>
      )}

      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        <StatCard label={t("vto.customers")} value={metrics.customers} hint={t("vto.customersHint")} icon={Users} />
        <StatCard label={t("vto.images")} value={metrics.tryOns} hint={t("vto.imagesHint")} icon={ImageIcon} />
        <StatCard label={t("vto.perCustomer")} value={metrics.perCustomer} hint={t("vto.perCustomerHint")} icon={Layers} />
        <StatCard label={t("vto.contacts")} value={metrics.contacts} hint={t("vto.contactsHint")} icon={Contact} />
      </div>

      {/* Toolbar */}
      <Card>
        <CardContent className="space-y-3 p-4">
          <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t("vto.searchPlaceholder")}
                className="pl-9"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="w-[150px]"
                aria-label={t("data.fromDate")}
              />
              <span className="text-sm text-muted-foreground">{t("vto.to")}</span>
              <Input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="w-[150px]"
                aria-label={t("data.toDate")}
              />
              <Select value={sortOrder} onValueChange={(v) => setSortOrder(v as SortOrder)}>
                <SelectTrigger className="w-[150px]">
                  <SelectValue placeholder={t("data.sort")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="newest">{t("vto.newest")}</SelectItem>
                  <SelectItem value="oldest">{t("vto.oldest")}</SelectItem>
                </SelectContent>
              </Select>
              {hasFilters && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setSearch("");
                    setFromDate("");
                    setToDate("");
                    setService("all");
                  }}
                >
                  {t("vto.clear")}
                </Button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setService("all")}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                service === "all" ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted"
              }`}
            >
              {t("vto.allServices")} · {searched.length}
            </button>
            {SERVICES.filter((k) => serviceCounts[k] > 0).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setService(service === k ? "all" : k)}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                  service === k ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted"
                }`}
              >
                {t(`vtoResult.${k}` as never)} · {serviceCounts[k]}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Customers */}
      {filteredSessions.length === 0 ? (
        <Card>
          <CardContent className="flex min-h-[200px] items-center justify-center">
            <p className="text-muted-foreground">{t("vto.empty")}</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredSessions.slice(0, visible).map((session) => {
            const results = resultsFor(session);
            const withImages = results.filter((r) => r.output_url);
            const rating = average(session.results.flatMap((r) => r.ratings.map((x) => x.rating)));
            const isOpen = expanded.has(session.id);
            const byService = SERVICES.map((k) => [k, results.filter((r) => vtoResultService(r) === k).length] as const).filter(
              ([, n]) => n > 0
            );
            const name = session.customer_name?.trim();
            const baseImage = baseImageOf(session);

            return (
              <Card key={session.id} className="overflow-hidden">
                <button
                  type="button"
                  onClick={() => toggle(session.id)}
                  aria-expanded={isOpen}
                  className="flex w-full flex-col gap-4 p-4 text-left transition-colors hover:bg-muted/40 lg:flex-row lg:items-center"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-4">
                    <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-muted ring-2 ring-primary/30">
                      {baseImage.src ? (
                        <SafeImg
                          src={baseImage.src}
                          alt={baseImage.isFallback ? t("vto.notBasePhoto") : t("vto.baseImage")}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center">
                          <Users className="h-6 w-6 text-muted-foreground" />
                        </div>
                      )}
                      {baseImage.isFallback && (
                        <span
                          className="absolute inset-x-0 bottom-0 bg-amber-500/90 py-0.5 text-center text-[9px] font-semibold leading-tight text-white"
                          title={t("vto.notBasePhotoHint")}
                        >
                          {t("vto.firstTryOn")}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                        <span className="truncate font-semibold">
                          {name || `${t("vto.customer")} #${session.id}`}
                        </span>
                        {session.customer_phone && (
                          <span className="inline-flex items-center gap-1 text-sm text-muted-foreground">
                            <Phone className="h-3 w-3" />
                            {session.customer_phone}
                          </span>
                        )}
                        {session.customer_contact_source === "matched" && (
                          <span
                            className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-medium text-amber-800"
                            title={t("vto.matchedContactHint")}
                          >
                            {t("vto.matchedContact")}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                        <span>{formatDateTime(session.created_at, locale)}</span>
                        <span>{t("vto.nTryOns", { count: results.length })}</span>
                        <Rating value={rating} />
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {byService.map(([k, n]) => (
                          <span
                            key={k}
                            className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${SERVICE_STYLES[k]}`}
                          >
                            {t(`vtoResult.${k}` as never)} {n}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1.5">
                      <ArrowRight className="mr-1 hidden h-4 w-4 text-muted-foreground sm:block" />
                      {withImages.slice(0, MAX_THUMBS).map((r) => (
                        <div
                          key={r.id}
                          className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-muted"
                          title={vtoResultLabel(r, t, tr)}
                        >
                          <SafeImg
                            src={r.output_url}
                            alt={vtoResultLabel(r, t, tr)}
                            className="h-full w-full object-cover"
                          />
                        </div>
                      ))}
                      {withImages.length > MAX_THUMBS && (
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-muted text-xs font-semibold text-muted-foreground">
                          +{withImages.length - MAX_THUMBS}
                        </div>
                      )}
                    </div>
                    <ChevronDown
                      className={`ml-auto h-5 w-5 shrink-0 text-muted-foreground transition-transform lg:ml-2 ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </div>
                </button>

                {isOpen && (
                  <div className="border-t bg-muted/20 p-4">
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                      {results.map((r) => {
                        const label = vtoResultLabel(r, t, tr);
                        const kind = vtoResultService(r);
                        return (
                          <button
                            key={r.id}
                            type="button"
                            onClick={() =>
                              setCompare({ session, results, index: results.indexOf(r) })
                            }
                            className="group overflow-hidden rounded-lg border bg-background text-left transition hover:shadow-md focus-visible:outline-2 focus-visible:outline-primary"
                          >
                            <div className="relative aspect-[3/4] bg-muted">
                              {r.output_url ? (
                                <SafeImg
                                  src={r.output_url}
                                  alt={label}
                                  className="h-full w-full object-cover transition group-hover:scale-[1.02]"
                                />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center">
                                  <ImageIcon className="h-6 w-6 text-muted-foreground" />
                                </div>
                              )}
                              <span
                                className={`absolute left-2 top-2 rounded-full px-2 py-0.5 text-[10px] font-semibold ${SERVICE_STYLES[kind]}`}
                              >
                                {t(`vtoResult.${kind}` as never)}
                              </span>
                            </div>
                            <div className="space-y-1 p-2">
                              <p className="line-clamp-2 text-xs font-medium leading-snug">
                                {vtoResultValue(r, t) ? tr(vtoResultValue(r, t)) : label}
                              </p>
                              <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                                <span>{formatTime(r.created_at, locale)}</span>
                                <Rating value={resultRating(r)} />
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </Card>
            );
          })}

          <div className="flex flex-col items-center gap-2 pt-2">
            <p className="text-xs text-muted-foreground">
              {t("vto.showing", {
                shown: Math.min(visible, filteredSessions.length),
                total: filteredSessions.length,
              })}
            </p>
            {visible < filteredSessions.length && (
              <Button variant="outline" onClick={() => setVisible((v) => v + PAGE_SIZE)}>
                {t("vto.showMore")}
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Before / after viewer */}
      <Dialog open={!!compare} onOpenChange={(open) => !open && setCompare(null)}>
        <DialogContent className="max-w-4xl sm:max-w-4xl">
          {compare && current && (
            <div className="space-y-4">
              <div>
                <DialogTitle className="pr-8">{vtoResultLabel(current, t, tr)}</DialogTitle>
                <DialogDescription>
                  {compare.session.customer_name?.trim() || `${t("vto.customer")} #${compare.session.id}`}
                  {compare.session.customer_phone ? ` · ${compare.session.customer_phone}` : ""}
                  {" · "}
                  {formatDateTime(current.created_at, locale)}
                </DialogDescription>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {[
                  {
                    label: baseImageOf(compare.session).isFallback ? t("vto.firstTryOn") : t("vto.before"),
                    src: baseImageOf(compare.session).src,
                    note: baseImageOf(compare.session).isFallback ? t("vto.notBasePhotoHint") : null,
                  },
                  { label: t("vto.after"), src: current.output_url, note: null },
                ].map(({ label, src, note }) => (
                  <figure key={label} className="space-y-1.5">
                    <div className="aspect-[3/4] overflow-hidden rounded-lg bg-muted">
                      {src ? (
                        <SafeImg key={src} src={src} alt={label} className="h-full w-full object-contain" />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center">
                          <ImageIcon className="h-8 w-8 text-muted-foreground" />
                        </div>
                      )}
                    </div>
                    <figcaption className="text-center text-xs font-medium text-muted-foreground">
                      {label}
                    </figcaption>
                    {note && (
                      <p className="rounded-md bg-amber-50 px-2 py-1 text-center text-[11px] text-amber-800">
                        {note}
                      </p>
                    )}
                  </figure>
                ))}
              </div>

              <div className="flex items-center justify-between gap-2">
                <Button variant="outline" size="sm" onClick={() => step(-1)} disabled={compare.results.length < 2}>
                  <ChevronLeft className="mr-1 h-4 w-4" /> {t("vto.previous")}
                </Button>
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <span>
                    {compare.index + 1} / {compare.results.length}
                  </span>
                  <Rating value={resultRating(current)} />
                </div>
                <Button variant="outline" size="sm" onClick={() => step(1)} disabled={compare.results.length < 2}>
                  {t("vto.next")} <ChevronRight className="ml-1 h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default DataPage;
