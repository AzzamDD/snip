import geoip from "geoip-lite";

export type Geo = { country: string | null; city: string | null };

export function getClientIp(headers: Headers): string | null {
  const xff = headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim();
  return headers.get("x-real-ip") ?? headers.get("cf-connecting-ip");
}

/**
 * Prioritas: header dari CDN (Cloudflare/Vercel) -> lookup offline MaxMind (geoip-lite).
 */
export function resolveGeo(headers: Headers): Geo {
  const headerCountry =
    headers.get("cf-ipcountry") ??
    headers.get("x-vercel-ip-country") ??
    headers.get("x-country-code");
  if (headerCountry && /^[A-Za-z]{2}$/.test(headerCountry) && headerCountry.toUpperCase() !== "XX") {
    return {
      country: headerCountry.toUpperCase(),
      city: headers.get("x-vercel-ip-city") ? decodeURIComponent(headers.get("x-vercel-ip-city")!) : null,
    };
  }

  const ip = getClientIp(headers);
  if (ip) {
    try {
      const hit = geoip.lookup(ip);
      if (hit?.country) return { country: hit.country, city: hit.city || null };
    } catch {
      /* ignore */
    }
  }
  return { country: null, city: null };
}

const regionNames =
  typeof Intl !== "undefined" && "DisplayNames" in Intl
    ? new Intl.DisplayNames(["id"], { type: "region" })
    : null;

export function countryName(code: string | null): string {
  if (!code) return "Tidak diketahui";
  try {
    return regionNames?.of(code) ?? code;
  } catch {
    return code;
  }
}

export function flagEmoji(code: string | null): string {
  if (!code || code.length !== 2) return "🌐";
  return String.fromCodePoint(...[...code.toUpperCase()].map((c) => 127397 + c.charCodeAt(0)));
}
