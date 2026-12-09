"use client";

import { useCallback } from "react";
import { useTranslations } from "next-intl";
import en from "@/messages/en.json";

/**
 * The API helpers in lib/api return English fallback messages ("Failed to fetch sessions").
 * This turns one of those into the current language. A message the backend sent (already
 * localized through Accept-Language) passes through unchanged; an empty one falls back to
 * `fallbackKey`, or to a generic error.
 */
const KNOWN: Record<string, string> = Object.fromEntries(
  Object.entries(en.apiMessages).map(([key, text]) => [text, key])
);

export function useApiMessage() {
  const t = useTranslations();
  return useCallback(
    (message?: string | null, fallbackKey?: string): string => {
      const text = (message ?? "").trim();
      // "Image upload failed (413)" -> "Image upload failed"
      const key = KNOWN[text] ?? KNOWN[text.replace(/\s*\([^)]*\)$/, "")];
      if (key) return t(`apiMessages.${key}` as Parameters<typeof t>[0]);
      if (text) return text;
      return t((fallbackKey ?? "apiMessages.generic") as Parameters<typeof t>[0]);
    },
    [t]
  );
}
