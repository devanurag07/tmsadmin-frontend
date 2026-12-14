/**
 * Countries for "Customer phone country" (salon.phone_country).
 * Copy of FLUX_VERSION_3/core/constants/phone-countries.ts (names and dial codes only): keep in sync.
 */
export const PHONE_COUNTRIES: { iso: string; name: string; dial: string }[] = [
  { iso: "IN", name: "India", dial: "91" },
  { iso: "AE", name: "United Arab Emirates", dial: "971" },
  { iso: "SA", name: "Saudi Arabia", dial: "966" },
  { iso: "KW", name: "Kuwait", dial: "965" },
  { iso: "QA", name: "Qatar", dial: "974" },
  { iso: "BH", name: "Bahrain", dial: "973" },
  { iso: "OM", name: "Oman", dial: "968" },
  { iso: "US", name: "United States", dial: "1" },
  { iso: "CA", name: "Canada", dial: "1" },
  { iso: "GB", name: "United Kingdom", dial: "44" },
  { iso: "AU", name: "Australia", dial: "61" },
  { iso: "NZ", name: "New Zealand", dial: "64" },
  { iso: "SG", name: "Singapore", dial: "65" },
  { iso: "MY", name: "Malaysia", dial: "60" },
  { iso: "TH", name: "Thailand", dial: "66" },
  { iso: "ID", name: "Indonesia", dial: "62" },
  { iso: "PH", name: "Philippines", dial: "63" },
  { iso: "VN", name: "Vietnam", dial: "84" },
  { iso: "HK", name: "Hong Kong", dial: "852" },
  { iso: "CN", name: "China", dial: "86" },
  { iso: "JP", name: "Japan", dial: "81" },
  { iso: "KR", name: "South Korea", dial: "82" },
  { iso: "NP", name: "Nepal", dial: "977" },
  { iso: "BD", name: "Bangladesh", dial: "880" },
  { iso: "LK", name: "Sri Lanka", dial: "94" },
  { iso: "PK", name: "Pakistan", dial: "92" },
  { iso: "MV", name: "Maldives", dial: "960" },
  { iso: "IL", name: "Israel", dial: "972" },
  { iso: "JO", name: "Jordan", dial: "962" },
  { iso: "LB", name: "Lebanon", dial: "961" },
  { iso: "EG", name: "Egypt", dial: "20" },
  { iso: "TR", name: "Turkey", dial: "90" },
  { iso: "GR", name: "Greece", dial: "30" },
  { iso: "DE", name: "Germany", dial: "49" },
  { iso: "FR", name: "France", dial: "33" },
  { iso: "IT", name: "Italy", dial: "39" },
  { iso: "ES", name: "Spain", dial: "34" },
  { iso: "NL", name: "Netherlands", dial: "31" },
  { iso: "IE", name: "Ireland", dial: "353" },
  { iso: "RU", name: "Russia", dial: "7" },
  { iso: "UZ", name: "Uzbekistan", dial: "998" },
  { iso: "KE", name: "Kenya", dial: "254" },
  { iso: "ZA", name: "South Africa", dial: "27" },
];

export const countryFlag = (iso: string) =>
  iso.toUpperCase().replace(/./g, (ch) => String.fromCodePoint(127397 + ch.charCodeAt(0)));

export const phoneCountryLabel = (iso?: string | null) => {
  const c = PHONE_COUNTRIES.find((x) => x.iso === (iso || "").toUpperCase());
  return c ? `${countryFlag(c.iso)} ${c.name} (+${c.dial})` : iso || "";
};
