"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocale } from "next-intl";
import api from "@/lib/api/axios_api";
import { defaultLocale } from "@/i18n/config";

/**
 * Display-only translation of text that comes from the API (catalogue names such as
 * "French Crop" or "Nehru Jacket"). The admin API returns catalogue data untranslated on
 * purpose (edit forms must save back the source text), so pages translate what they *show*
 * through the backend's shared translation store (POST /api/i18n/translate/). The data,
 * filters and keys keep the source text; only the rendered label changes.
 *
 * Until a translation arrives (or if the call fails) the source text is shown.
 * Results are cached per locale in memory and in localStorage.
 */

const CHUNK = 100; // backend limit per call
const STORAGE_PREFIX = "tms-tt:";

const cache = new Map<string, Map<string, string>>();
const inflight = new Map<string, Promise<void>>(); // `${locale}\u0000${text}` -> pending call

function store(locale: string): Map<string, string> {
  let m = cache.get(locale);
  if (!m) {
    m = new Map();
    try {
      const saved = localStorage.getItem(STORAGE_PREFIX + locale);
      if (saved) for (const [k, v] of Object.entries(JSON.parse(saved) as Record<string, string>)) m.set(k, v);
    } catch {
      /* no storage / bad data: start empty */
    }
    cache.set(locale, m);
  }
  return m;
}

function persist(locale: string) {
  try {
    localStorage.setItem(STORAGE_PREFIX + locale, JSON.stringify(Object.fromEntries(store(locale))));
  } catch {
    /* storage full or unavailable: memory cache still works */
  }
}

const translatable = (s: string) => /\p{L}{2,}/u.test(s);

async function fetchChunk(locale: string, texts: string[]) {
  const res = await api.post("/i18n/translate/", { texts, locale });
  const out: unknown = res.data?.data?.translations;
  if (!Array.isArray(out) || out.length !== texts.length) return;
  const m = store(locale);
  texts.forEach((src, i) => {
    const value = out[i];
    // The backend returns the source when it could not translate yet: don't cache that.
    if (typeof value === "string" && value.trim() && value !== src) m.set(src, value);
  });
  persist(locale);
}

/**
 * Returns `tr(text)`: the translation of `text` in the current UI language, or `text` itself
 * while it loads. Pass every text the component shows so they are fetched in one go.
 */
export function useTranslatedTexts(texts: (string | null | undefined)[]) {
  const locale = useLocale();
  const [version, setVersion] = useState(0);
  const key = useMemo(
    () => [...new Set(texts.map((s) => (s ?? "").trim()).filter(translatable))].sort().join("\u0001"),
    [texts]
  );

  useEffect(() => {
    if (locale === defaultLocale || !key) return;
    const m = store(locale);
    const wanted = key.split("\u0001");
    const missing = wanted.filter((s) => !m.has(s) && !inflight.has(`${locale}\u0000${s}`));
    const pending = wanted
      .map((s) => inflight.get(`${locale}\u0000${s}`))
      .filter(Boolean) as Promise<void>[];

    for (let i = 0; i < missing.length; i += CHUNK) {
      const chunk = missing.slice(i, i + CHUNK);
      const p = fetchChunk(locale, chunk)
        .catch(() => undefined)
        .finally(() => chunk.forEach((s) => inflight.delete(`${locale}\u0000${s}`)));
      chunk.forEach((s) => inflight.set(`${locale}\u0000${s}`, p));
      pending.push(p);
    }
    if (!pending.length) return;
    let alive = true;
    Promise.all(pending).then(() => alive && setVersion((v) => v + 1));
    return () => {
      alive = false;
    };
  }, [locale, key]);

  return useCallback(
    (text: string | null | undefined): string => {
      const src = (text ?? "").trim();
      if (!src || locale === defaultLocale) return text ?? "";
      return store(locale).get(src) ?? text ?? "";
    },
    // `version` changes when translations arrive, so consumers re-render with them.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [locale, version]
  );
}
