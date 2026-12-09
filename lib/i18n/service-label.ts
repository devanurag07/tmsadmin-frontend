import en from "@/messages/en.json";

const KEYS = new Set(Object.keys(en.serviceLabels));

/** Translated name of a service series key (hairstyle, skin, vto...), else the given fallback. */
export function serviceLabel(
  t: (key: never) => string,
  key: string,
  fallback?: string
): string {
  return KEYS.has(key) ? t(`serviceLabels.${key}` as never) : (fallback ?? key);
}
