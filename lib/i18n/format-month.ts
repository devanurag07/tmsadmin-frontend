import { parse, isValid } from "date-fns";

/**
 * Chart month labels are English "MMM yyyy" strings ("Jan 2026") because they double as join keys
 * with the API's monthly data. Localize them only for display.
 */
export function localizeMonthLabel(label: unknown, locale: string): string {
  const text = String(label ?? "");
  const d = parse(text, "MMM yyyy", new Date());
  return isValid(d) ? d.toLocaleDateString(locale, { month: "short", year: "numeric" }) : text;
}
