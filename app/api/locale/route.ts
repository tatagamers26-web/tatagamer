import { cookies } from "next/headers";
import {
  detectLocaleFromHeaders,
  GEO_LOCALE_COOKIE_NAME,
  LOCALE_COOKIE_NAME,
  normalizeLocale,
} from "@/lib/i18n/config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const cookieStore = await cookies();
  const manualCookie = normalizeLocale(cookieStore.get(LOCALE_COOKIE_NAME)?.value);

  if (manualCookie) {
    return Response.json(
      { locale: manualCookie, country: null, source: "cookie" },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  const detected = detectLocaleFromHeaders(request.headers);

  if (detected.source === "default") {
    const geoCookie = normalizeLocale(cookieStore.get(GEO_LOCALE_COOKIE_NAME)?.value);
    if (geoCookie) {
      return Response.json(
        { locale: geoCookie, country: detected.country, source: "geo-cookie" },
        { headers: { "Cache-Control": "no-store" } }
      );
    }
  }

  return Response.json(detected, {
    headers: { "Cache-Control": "no-store" },
  });
}
