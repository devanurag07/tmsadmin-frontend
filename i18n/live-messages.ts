/**
 * Live translation layer (server only).
 *
 * The committed locale files (filled by `npm run i18n:sync`) are the main source. Any string a
 * locale file is still missing is translated on the fly through the backend's shared translation
 * store (POST /api/i18n/translate/), checked, cached in this server process, and merged in.
 * English is the fallback for anything not (yet) translated, so a page never waits long or breaks:
 *
 *   - Requests use a short time budget. If the backend is still translating, the page renders with
 *     English for those strings; the backend keeps going and stores the result, so a later request
 *     gets it from its database in milliseconds.
 *   - A translation that changes an ICU placeholder ({name}, {count, plural, ...}) or a rich-text
 *     tag (<b>) is rejected and the English kept.
 *
 * Env (server-side only, never NEXT_PUBLIC_):
 *   I18N_SERVICE_TOKEN  shared secret, must equal the backend's I18N_SERVICE_TOKEN. Unset = layer off.
 *   I18N_API_URL        optional, overrides the API base URL passed in (e.g. http://localhost:8000/api).
 *
 * The same file lives in FLUX_VERSION_3, tms-clothing-frontend, tmsadmin-frontend and
 * chains-admin-panel: keep the copies in sync.
 */

export type Messages = { [key: string]: string | Messages };

const WAIT_MS = 1500; // how long one request may wait for live translations
const CHUNK = 100; // backend limit per call
const PARALLEL = 4;
const RETRY_AFTER_MS = 5 * 60 * 1000; // after a failed/partial fill, try again at most this often

/** locale -> key -> translated string, shared by every request in this server process. */
const filled = new Map<string, Map<string, string>>();
/** locale -> fill in progress (so concurrent requests share one round trip). */
const inflight = new Map<string, Promise<void>>();
/** locale -> time of the last attempt that left keys untranslated. */
const lastMiss = new Map<string, number>();

function flatten(obj: Messages, prefix = "", out: Record<string, string> = {}) {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object") flatten(v, key, out);
    else if (typeof v === "string") out[key] = v;
  }
  return out;
}

function setPath(target: Messages, dotted: string, value: string) {
  const parts = dotted.split(".");
  let node = target;
  for (const p of parts.slice(0, -1)) {
    if (!node[p] || typeof node[p] !== "object") node[p] = {};
    node = node[p] as Messages;
  }
  node[parts[parts.length - 1]] = value;
}

/** Deep copy of `base` with `override` laid over it. */
export function mergeMessages(base: Messages, override: Messages): Messages {
  const out: Messages = { ...base };
  for (const [key, value] of Object.entries(override)) {
    const prev = out[key];
    out[key] = value && typeof value === "object" && prev && typeof prev === "object" ? mergeMessages(prev, value) : value;
  }
  return out;
}

/**
 * Structural signature of an ICU message: argument names with their types, and rich-text tags.
 * Returns null if the message does not parse. Words inside plural/select branches are text, not args.
 */
export function icuSignature(msg: string): string | null {
  const args: string[] = [];
  let i = 0;
  const fail = () => {
    throw new Error("bad ICU");
  };
  const readIdent = () => {
    const m = /^\s*([^\s,{}]+)\s*/.exec(msg.slice(i));
    if (!m) fail();
    i += m![0].length;
    return m![1];
  };
  // Reads message text until an unmatched "}" (or the end, at top level).
  const readMessage = (nested: boolean) => {
    while (i < msg.length) {
      const c = msg[i];
      if (c === "'") {
        // '{' and '' escapes: skip the quoted part.
        const end = msg.indexOf("'", i + 1);
        i = end === -1 ? msg.length : end + 1;
      } else if (c === "{") {
        i++;
        readArgument();
      } else if (c === "}") {
        if (!nested) fail();
        return;
      } else i++;
    }
    if (nested) fail();
  };
  const readArgument = () => {
    const name = readIdent();
    if (msg[i] === "}") {
      args.push(name);
      i++;
      return;
    }
    if (msg[i] !== ",") fail();
    i++;
    const type = readIdent();
    if (type === "plural" || type === "select" || type === "selectordinal") {
      args.push(`${name}:${type}`);
      if (msg[i] !== ",") fail();
      i++;
      for (;;) {
        while (/\s/.test(msg[i] ?? "")) i++;
        if (msg[i] === "}") {
          i++;
          return;
        }
        const selector = readIdent();
        if (selector.startsWith("offset:")) continue;
        if (msg[i] !== "{") fail();
        i++;
        readMessage(true);
        i++; // closing brace of the branch
      }
    }
    // number/date/time with an optional style: skip to the matching brace.
    args.push(`${name}:${type}`);
    let depth = 1;
    while (i < msg.length && depth) {
      if (msg[i] === "{") depth++;
      else if (msg[i] === "}") depth--;
      i++;
    }
    if (depth) fail();
  };
  try {
    readMessage(false);
  } catch {
    return null;
  }
  const tags = [...msg.matchAll(/<\/?([\w-]+)\s*\/?>/g)].map((m) => m[0].replace(/\s/g, ""));
  return [...new Set(args)].sort().join("|") + "#" + tags.sort().join("");
}

async function translateChunk(apiBase: string, token: string, locale: string, texts: string[]) {
  const res = await fetch(`${apiBase.replace(/\/$/, "")}/i18n/translate/`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-I18n-Service-Token": token },
    body: JSON.stringify({ texts, locale }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`translate ${res.status}`);
  const json = await res.json();
  const out = json?.data?.translations;
  if (!Array.isArray(out) || out.length !== texts.length) throw new Error("translate: bad response");
  return out as unknown[];
}

async function fill(apiBase: string, token: string, locale: string, missing: [string, string][]) {
  const store = filled.get(locale) ?? new Map<string, string>();
  filled.set(locale, store);
  const chunks: [string, string][][] = [];
  for (let i = 0; i < missing.length; i += CHUNK) chunks.push(missing.slice(i, i + CHUNK));
  let incomplete = false;
  const work = async () => {
    for (let chunk = chunks.shift(); chunk; chunk = chunks.shift()) {
      try {
        const out = await translateChunk(apiBase, token, locale, chunk.map(([, en]) => en));
        chunk.forEach(([key, en], n) => {
          const value = out[n];
          // The backend returns the source unchanged when it could not translate: keep trying later.
          if (typeof value !== "string" || value === en) return void (incomplete = true);
          if (icuSignature(value) !== icuSignature(en)) return void (incomplete = true);
          store.set(key, value);
        });
      } catch {
        incomplete = true;
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(PARALLEL, chunks.length) }, work));
  if (incomplete) lastMiss.set(locale, Date.now());
  else lastMiss.delete(locale);
}

/**
 * Messages for `locale`: English, overlaid with the locale file, overlaid with live translations
 * for whatever the locale file is missing.
 */
export async function liveMessages(
  locale: string,
  english: Messages,
  localeFile: Messages | null,
  { defaultLocale = "en", apiBase }: { defaultLocale?: string; apiBase: string },
): Promise<Messages> {
  if (locale === defaultLocale) return english;
  let messages = mergeMessages(english, localeFile ?? {});

  const token = process.env.I18N_SERVICE_TOKEN;
  if (!token) return messages; // layer switched off: English fallback only

  const have = flatten(localeFile ?? {});
  const enFlat = flatten(english);
  const store = filled.get(locale);
  const missing = Object.entries(enFlat).filter(([k]) => !(k in have) && !store?.has(k));

  if (missing.length) {
    let pending = inflight.get(locale);
    const mayRetry = Date.now() - (lastMiss.get(locale) ?? 0) > RETRY_AFTER_MS;
    if (!pending && mayRetry) {
      pending = fill(process.env.I18N_API_URL || apiBase, token, locale, missing)
        .catch(() => undefined)
        .finally(() => inflight.delete(locale));
      inflight.set(locale, pending);
    }
    if (pending) await Promise.race([pending, new Promise((r) => setTimeout(r, WAIT_MS))]);
  }

  const live = filled.get(locale);
  if (live?.size) {
    messages = structuredClone(messages);
    for (const [key, value] of live) if (!(key in have)) setPath(messages, key, value);
  }
  return messages;
}
