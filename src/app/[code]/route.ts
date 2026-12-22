import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { clicks, links } from "@/db/schema";
import { eq } from "drizzle-orm";
import { parseUserAgent } from "@/lib/ua";
import { resolveGeo } from "@/lib/geo";

export const dynamic = "force-dynamic";

function refHost(ref: string | null, selfHost: string | null): string | null {
  if (!ref) return null;
  try {
    const h = new URL(ref).hostname.replace(/^www\./, "");
    return h === selfHost?.split(":")[0] ? null : h.slice(0, 255);
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;
  const [link] = await db.select({ id: links.id, url: links.url }).from(links).where(eq(links.code, code)).limit(1);

  if (!link) {
    return NextResponse.redirect(new URL("/?notfound=" + encodeURIComponent(code), req.url), 302);
  }

  // Catat klik; kegagalan analytics tidak boleh menghalangi redirect.
  try {
    const ua = parseUserAgent(req.headers.get("user-agent"));
    const geo = resolveGeo(req.headers);
    await db.insert(clicks).values({
      linkId: link.id,
      country: geo.country,
      city: geo.city?.slice(0, 120) ?? null,
      device: ua.device,
      browser: ua.browser,
      os: ua.os,
      referrer: refHost(req.headers.get("referer"), req.headers.get("host")),
    });
  } catch (e) {
    console.error("click log failed", e);
  }

  // 302 supaya browser tidak men-cache redirect (setiap klik tetap terhitung)
  return NextResponse.redirect(link.url, 302);
}
