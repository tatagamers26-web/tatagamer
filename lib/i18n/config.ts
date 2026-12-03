export const SUPPORTED_LOCALES = [
  "en",
  "es",
  "pt",
  "fr",
  "de",
  "hi",
  "id",
  "ar",
] as const;

export type Locale = (typeof SUPPORTED_LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_COOKIE_NAME = "NEXT_LOCALE";
export const GEO_LOCALE_COOKIE_NAME = "tatagamer_geo_locale";

export interface LocaleMeta {
  code: Locale;
  name: string;
  nativeName: string;
  flag: string;
  dir: "ltr" | "rtl";
}

export const LOCALE_META: Record<Locale, LocaleMeta> = {
  en: { code: "en", name: "English", nativeName: "English", flag: "🇺🇸", dir: "ltr" },
  es: { code: "es", name: "Spanish", nativeName: "Español", flag: "🇪🇸", dir: "ltr" },
  pt: { code: "pt", name: "Portuguese", nativeName: "Português", flag: "🇧🇷", dir: "ltr" },
  fr: { code: "fr", name: "French", nativeName: "Français", flag: "🇫🇷", dir: "ltr" },
  de: { code: "de", name: "German", nativeName: "Deutsch", flag: "🇩🇪", dir: "ltr" },
  hi: { code: "hi", name: "Hindi", nativeName: "हिन्दी", flag: "🇮🇳", dir: "ltr" },
  id: { code: "id", name: "Indonesian", nativeName: "Bahasa Indonesia", flag: "🇮🇩", dir: "ltr" },
  ar: { code: "ar", name: "Arabic", nativeName: "العربية", flag: "🇸🇦", dir: "rtl" },
};

const COUNTRY_TO_LOCALE: Record<string, Locale> = {
  // Spanish-speaking countries
  ES: "es", MX: "es", AR: "es", CO: "es", CL: "es", PE: "es", VE: "es",
  EC: "es", GT: "es", CU: "es", BO: "es", DO: "es", HN: "es", PY: "es",
  SV: "es", NI: "es", CR: "es", PA: "es", UY: "es", GQ: "es", PR: "es",
  // Portuguese-speaking countries
  BR: "pt", PT: "pt", AO: "pt", MZ: "pt", CV: "pt", GW: "pt", ST: "pt",
  // French-speaking countries
  FR: "fr", BE: "fr", MC: "fr", LU: "fr", SN: "fr", CI: "fr", CM: "fr",
  ML: "fr", BF: "fr", NE: "fr", MG: "fr", HT: "fr", CD: "fr", CG: "fr",
  GA: "fr", TG: "fr", BJ: "fr", GN: "fr",
  // German-speaking countries
  DE: "de", AT: "de", CH: "de", LI: "de",
  // India (multilingual — default to English; Hindi remains selectable)
  IN: "en",
  // Indonesia
  ID: "id",
  // Arabic-speaking countries
  SA: "ar", AE: "ar", EG: "ar", MA: "ar", DZ: "ar", IQ: "ar", JO: "ar",
  KW: "ar", QA: "ar", OM: "ar", BH: "ar", LB: "ar", TN: "ar", LY: "ar",
  YE: "ar", SY: "ar", SD: "ar", PS: "ar", MR: "ar",
  // English-speaking / default English countries
  US: "en", GB: "en", CA: "en", AU: "en", NZ: "en", IE: "en", SG: "en",
  PH: "en", ZA: "en", NG: "en", KE: "en", PK: "en", BD: "en", MY: "en",
};

const TIMEZONE_TO_COUNTRY: Record<string, string> = {
  // India
  "Asia/Kolkata": "IN",
  "Asia/Calcutta": "IN",
  // Indonesia
  "Asia/Jakarta": "ID",
  "Asia/Pontianak": "ID",
  "Asia/Makassar": "ID",
  "Asia/Jayapura": "ID",
  // Brazil & Portugal
  "America/Sao_Paulo": "BR",
  "America/Fortaleza": "BR",
  "America/Recife": "BR",
  "America/Bahia": "BR",
  "America/Manaus": "BR",
  "America/Belem": "BR",
  "America/Cuiaba": "BR",
  "America/Campo_Grande": "BR",
  "America/Porto_Velho": "BR",
  "Europe/Lisbon": "PT",
  "Atlantic/Azores": "PT",
  // Spanish-speaking
  "Europe/Madrid": "ES",
  "Atlantic/Canary": "ES",
  "America/Mexico_City": "MX",
  "America/Monterrey": "MX",
  "America/Cancun": "MX",
  "America/Tijuana": "MX",
  "America/Argentina/Buenos_Aires": "AR",
  "America/Buenos_Aires": "AR",
  "America/Bogota": "CO",
  "America/Lima": "PE",
  "America/Santiago": "CL",
  "America/Caracas": "VE",
  "America/Guayaquil": "EC",
  "America/Guatemala": "GT",
  "America/Havana": "CU",
  "America/La_Paz": "BO",
  "America/Santo_Domingo": "DO",
  "America/Tegucigalpa": "HN",
  "America/Asuncion": "PY",
  "America/El_Salvador": "SV",
  "America/Managua": "NI",
  "America/Costa_Rica": "CR",
  "America/Panama": "PA",
  "America/Montevideo": "UY",
  // French-speaking
  "Europe/Paris": "FR",
  "Europe/Brussels": "BE",
  "Europe/Monaco": "MC",
  "Africa/Dakar": "SN",
  "Africa/Abidjan": "CI",
  // German-speaking
  "Europe/Berlin": "DE",
  "Europe/Busingen": "DE",
  "Europe/Vienna": "AT",
  "Europe/Zurich": "CH",
  // Arabic-speaking
  "Asia/Riyadh": "SA",
  "Asia/Dubai": "AE",
  "Africa/Cairo": "EG",
  "Africa/Casablanca": "MA",
  "Africa/Algiers": "DZ",
  "Asia/Baghdad": "IQ",
  "Asia/Amman": "JO",
  "Asia/Kuwait": "KW",
  "Asia/Qatar": "QA",
  "Asia/Muscat": "OM",
  "Asia/Bahrain": "BH",
  "Asia/Beirut": "LB",
  "Africa/Tunis": "TN",
  "Africa/Tripoli": "LY",
  "Asia/Aden": "YE",
  "Asia/Damascus": "SY",
  "Africa/Khartoum": "SD",
};

export function isSupportedLocale(value: string | null | undefined): value is Locale {
  if (!value) return false;
  return (SUPPORTED_LOCALES as readonly string[]).includes(value);
}

export function normalizeLocale(value: string | null | undefined): Locale | null {
  if (!value) return null;
  const clean = value.trim().toLowerCase();
  if (isSupportedLocale(clean)) return clean;
  const base = clean.split(/[-_]/)[0];
  if (base && isSupportedLocale(base)) return base;
  return null;
}

export function countryToLocale(countryCode: string | null | undefined): Locale | null {
  if (!countryCode) return null;
  const code = countryCode.trim().toUpperCase();
  if (!code || code === "XX" || code === "T1") return null;
  return COUNTRY_TO_LOCALE[code] ?? null;
}

export function parseAcceptLanguage(header: string | null | undefined): Locale | null {
  if (!header) return null;
  const candidates = header
    .split(",")
    .map((part) => {
      const [tag, qPart] = part.trim().split(";");
      const q = qPart?.startsWith("q=") ? Number(qPart.slice(2)) : 1;
      return { tag: tag?.trim() ?? "", q: Number.isFinite(q) ? q : 0 };
    })
    .sort((a, b) => b.q - a.q);

  for (const c of candidates) {
    const matched = normalizeLocale(c.tag);
    if (matched) return matched;
  }
  return null;
}

export function extractCountryFromHeaders(headers: Headers): string | null {
  const headerKeys = [
    "cf-ipcountry",
    "x-vercel-ip-country",
    "cloudfront-viewer-country",
    "x-country-code",
    "x-geo-country",
  ];
  for (const key of headerKeys) {
    const val = headers.get(key)?.trim().toUpperCase();
    if (val && /^[A-Z]{2}$/.test(val) && val !== "XX" && val !== "T1") {
      return val;
    }
  }
  return null;
}

export function detectLocaleFromHeaders(headers: Headers): {
  locale: Locale;
  country: string | null;
  source: "country" | "accept-language" | "default";
} {
  const country = extractCountryFromHeaders(headers);
  const byCountry = countryToLocale(country);
  if (byCountry) {
    return { locale: byCountry, country, source: "country" };
  }

  const byAccept = parseAcceptLanguage(headers.get("accept-language"));
  if (byAccept) {
    return { locale: byAccept, country, source: "accept-language" };
  }

  return { locale: DEFAULT_LOCALE, country, source: "default" };
}

export function detectCountryFromTimezone(timeZone: string | null | undefined): string | null {
  if (!timeZone) return null;
  return TIMEZONE_TO_COUNTRY[timeZone.trim()] ?? null;
}
