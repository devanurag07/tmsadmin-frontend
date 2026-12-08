import { cookies, headers } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import { defaultLocale, isLocale, LOCALE_COOKIE } from "./config";
import { liveMessages, type Messages } from "./live-messages";

// No locale in the URL: the NEXT_LOCALE cookie decides, then the browser language.
export default getRequestConfig(async () => {
  const cookieLocale = (await cookies()).get(LOCALE_COOKIE)?.value;
  const browserLocale = (await headers()).get("accept-language")?.split(",")[0]?.split("-")[0];
  const locale = isLocale(cookieLocale) ? cookieLocale : isLocale(browserLocale) ? browserLocale : defaultLocale;

  // Locale file first, then live translations for anything it lacks, then English.
  const english = (await import("../messages/en.json")).default as Messages;
  let localeFile: Messages | null = null;
  if (locale !== defaultLocale) {
    try {
      localeFile = (await import(`../messages/${locale}.json`)).default as Messages;
    } catch {
      /* no file yet (e.g. a newly added language): translated live */
    }
  }
  const messages = await liveMessages(locale, english, localeFile, { defaultLocale, apiBase: "https://api.trymystyle.co.in/api" /* same as lib/api/axios_api.ts */ });

  return { locale, messages };
});
