#!/usr/bin/env node
/**
 * Keep every locale file complete relative to the English source.
 *
 *   node scripts/i18n-sync.mjs            # machine-translate missing keys and write them
 *   node scripts/i18n-sync.mjs --check    # exit 1 if any locale is missing keys (CI / lint)
 *   node scripts/i18n-sync.mjs --only hi,it
 *   node scripts/i18n-sync.mjs --retranslate   # also redo values still identical to English
 *
 * Config (env): OPENAI_API_KEY (required to fill; read from .env.local, .env or ../../ADMIN---DJANGO/.env if unset), TRANSLATION_MODEL (default gpt-6-luna).
 * Locale list is read from the app's i18n config; messages dir is auto-detected
 * (locales/ or messages/). Output is plain JSON, committed and reviewable in git.
 * The same script lives in every TMS frontend: keep the copies in sync.
 */
import fs from "node:fs";
import path from "node:path";

// OPENAI_API_KEY: taken from the shell if set, else from this app's .env.local/.env,
// else from the backend's ADMIN---DJANGO/.env. Existing variables are never overridden.
for (const f of [".env.local", ".env", "../../ADMIN---DJANGO/.env"]) {
  const p = path.resolve(process.cwd(), f);
  if (!process.env.OPENAI_API_KEY && fs.existsSync(p)) {
    try { process.loadEnvFile(p); } catch { /* unreadable or malformed: try the next one */ }
  }
}

const root = process.cwd();
const args = process.argv.slice(2);
const CHECK = args.includes("--check");
const RETRANSLATE = args.includes("--retranslate");
const onlyArg = args[args.indexOf("--only") + 1];
const ONLY = args.includes("--only") && onlyArg ? onlyArg.split(",") : null;
const MODEL = process.env.TRANSLATION_MODEL || "gpt-6-luna";
const BATCH = 60;

const LANGUAGE_NAMES = {
  en: "English", es: "Spanish", fr: "French", de: "German", it: "Italian", pt: "Portuguese",
  ja: "Japanese", zh: "Simplified Chinese", hi: "Hindi", ar: "Arabic", te: "Telugu",
  el: "Greek", he: "Hebrew", ta: "Tamil", kn: "Kannada", mr: "Marathi",
};

const dir = ["locales", "messages"].map((d) => path.join(root, d)).find((d) => fs.existsSync(d));
if (!dir) throw new Error("No locales/ or messages/ directory found");

function readLocales() {
  for (const file of ["i18n/config.ts", "i18n.config.ts", "i18n.ts", "i18n/request.ts"]) {
    const p = path.join(root, file);
    if (!fs.existsSync(p)) continue;
    const m = fs.readFileSync(p, "utf8").match(/export const locales\s*=\s*\[([^\]]+)\]/);
    if (m) return [...m[1].matchAll(/['"]([a-z-]+)['"]/g)].map((x) => x[1]);
  }
  throw new Error("Could not find `export const locales = [...]` in the i18n config");
}

function flatten(obj, prefix = "", out = {}) {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object" && !Array.isArray(v)) flatten(v, key, out);
    else out[key] = v;
  }
  return out;
}

/** Rebuild nested JSON in the English key order; extra keys not in English are dropped. */
function unflattenLike(source, flat, prefix = "") {
  const out = {};
  for (const [k, v] of Object.entries(source)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object" && !Array.isArray(v)) out[k] = unflattenLike(v, flat, key);
    else if (flat[key] !== undefined) out[k] = flat[key];
  }
  return out;
}

// Values still equal to English after a fill, other than placeholder/number/symbol-only strings.
const untranslated = (v, enV) => v === enV && /\p{L}{2}/u.test(String(enV).replace(/\{[^}]*\}/g, "").replace(/\b(ms|min|px|AI|OK|VTO)\b/g, ""));

async function translateBatch(entries, locale, strict = false) {
  const language = LANGUAGE_NAMES[locale] || locale;
  const prompt =
    `Translate the values of this JSON object from English into ${language} for the UI of a ` +
    `beauty salon / smart-mirror app. Return a JSON object with exactly the same keys. Keep ICU ` +
    `placeholders like {count} and {name}, ICU plural/select syntax, HTML tags, brand names, ` +
    `numbers and emoji unchanged. Be concise and natural.` +
    (strict
      ? ` These values were previously left in English: every value MUST now be written in ${language}. ` +
        `Do not keep English words or loanwords (e.g. "Home", "Report", "Taper Fade", "Makeup", "Email") when ` +
        `${language} has its own word or a descriptive phrase; for hairstyle, fade, colour or technique names, ` +
        `use the short term a ${language}-speaking stylist would say. Keep each value about as short as ` +
        `the English (these are buttons and titles): at most one or two words longer, never a description.`
      : "") +
    `\n\n` +
    JSON.stringify(Object.fromEntries(entries), null, 1);
  const res = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
    body: JSON.stringify({ model: MODEL, input: prompt, text: { format: { type: "json_object" } } }),
  });
  if (!res.ok) throw new Error(`OpenAI ${res.status}: ${await res.text()}`);
  const data = await res.json();
  const text =
    data.output_text ??
    data.output?.flatMap((o) => o.content ?? []).find((c) => c.type === "output_text")?.text;
  const parsed = JSON.parse(text);
  return entries.map(([k]) => [k, typeof parsed[k] === "string" ? parsed[k] : undefined]);
}

const locales = readLocales();
const en = JSON.parse(fs.readFileSync(path.join(dir, "en.json"), "utf8"));
const enFlat = flatten(en);
let missingTotal = 0;

for (const locale of locales) {
  if (locale === "en" || (ONLY && !ONLY.includes(locale))) continue;
  const file = path.join(dir, `${locale}.json`);
  const current = fs.existsSync(file) ? flatten(JSON.parse(fs.readFileSync(file, "utf8"))) : {};
  const missing = Object.entries(enFlat).filter(([k, v]) => typeof v === "string" && typeof current[k] !== "string");
  const same = RETRANSLATE ? Object.entries(enFlat).filter(([k, v]) => typeof current[k] === "string" && untranslated(current[k], v)) : [];
  missingTotal += missing.length;
  console.log(`${locale}: ${missing.length} missing of ${Object.keys(enFlat).length}` + (RETRANSLATE ? `, ${same.length} still in English` : ""));
  if (!CHECK && same.length && process.env.OPENAI_API_KEY) {
    for (let i = 0; i < same.length; i += BATCH) {
      for (const [k, v] of await translateBatch(same.slice(i, i + BATCH), locale, true)) {
        const tags = (x) => [...String(x).matchAll(/<\/?(\w+)>/g)].map((m) => m[0]).sort().join();
        if (v && tags(v) === tags(enFlat[k])) current[k] = v;
      }
    }
    if (!missing.length) fs.writeFileSync(file, JSON.stringify(unflattenLike(en, current), null, 2) + "\n");
  }
  if (CHECK || missing.length === 0) continue;
  if (!process.env.OPENAI_API_KEY) throw new Error("OPENAI_API_KEY not found: set it in the shell, in this app\u0027s .env.local, or in ../../ADMIN---DJANGO/.env");

  for (let i = 0; i < missing.length; i += BATCH) {
    const chunk = missing.slice(i, i + BATCH);
    for (const [k, v] of await translateBatch(chunk, locale)) {
      if (!v) continue;
      // Rich-text tags (<b>, <code>, ...) must survive translation, or t.rich() breaks: skip and report.
      const tags = (x) => [...String(x).matchAll(/<\/?(\w+)>/g)].map((m) => m[0]).sort().join();
      if (tags(v) !== tags(enFlat[k])) { console.warn(`\n  skipped ${locale} ${k}: tags changed (${v})`); continue; }
      current[k] = v;
    }
    process.stdout.write(`  ${Math.min(i + BATCH, missing.length)}/${missing.length}\r`);
  }
  fs.writeFileSync(file, JSON.stringify(unflattenLike(en, current), null, 2) + "\n");
  console.log(`  wrote ${path.relative(root, file)}`);
}

if (CHECK && missingTotal > 0) {
  console.error(`\n${missingTotal} missing translations. Run: node scripts/i18n-sync.mjs`);
  process.exit(1);
}
