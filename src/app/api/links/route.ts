import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { links } from "@/db/schema";
import { eq } from "drizzle-orm";
import { ALIAS_RE, RESERVED_CODES, generateCode, normalizeUrl } from "@/lib/code";
import { OWNER_COOKIE } from "@/lib/owner";
import { rateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/geo";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers) ?? "local";
  const rl = rateLimit(`create:${ip}`, 20, 60_000);
  if (!rl.ok) {
    return NextResponse.json(
      { error: `Terlalu banyak permintaan. Coba lagi dalam ${rl.retryAfter} detik.` },
      { status: 429, headers: { "Retry-After": String(rl.retryAfter) } },
    );
  }

  let body: { url?: unknown; alias?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Body JSON tidak valid." }, { status: 400 });
  }

  const url = typeof body.url === "string" ? normalizeUrl(body.url) : null;
  if (!url) {
    return NextResponse.json({ error: "URL tidak valid. Gunakan http:// atau https://." }, { status: 400 });
  }

  // Cegah redirect loop ke layanan ini sendiri
  const host = req.headers.get("host");
  if (host && new URL(url).host === host) {
    return NextResponse.json({ error: "Tidak bisa memperpendek link milik layanan ini." }, { status: 400 });
  }

  const alias = typeof body.alias === "string" ? body.alias.trim() : "";
  if (alias && (!ALIAS_RE.test(alias) || RESERVED_CODES.has(alias.toLowerCase()))) {
    return NextResponse.json(
      { error: "Alias harus 3–32 karakter (huruf, angka, - atau _) dan tidak boleh kata terlarang." },
      { status: 400 },
    );
  }

  let ownerId = req.cookies.get(OWNER_COOKIE)?.value ?? "";
  const isNewOwner = !/^[a-f0-9-]{36}$/.test(ownerId);
  if (isNewOwner) ownerId = randomUUID();

  let created: { code: string } | undefined;
  try {
    if (alias) {
      const taken = await db.select({ id: links.id }).from(links).where(eq(links.code, alias)).limit(1);
      if (taken.length) return NextResponse.json({ error: "Alias sudah dipakai." }, { status: 409 });
      [created] = await db.insert(links).values({ code: alias, url, ownerId }).returning({ code: links.code });
    } else {
      for (let i = 0; i < 5 && !created; i++) {
        const rows = await db
          .insert(links)
          .values({ code: generateCode(i < 3 ? 6 : 7), url, ownerId })
          .onConflictDoNothing({ target: links.code })
          .returning({ code: links.code });
        created = rows[0];
      }
      if (!created) return NextResponse.json({ error: "Gagal membuat kode unik." }, { status: 500 });
    }
  } catch (error) {
    const code = error instanceof Error && "code" in error ? String(error.code) : "";
    if (code === "28P01") {
      return NextResponse.json(
        { error: "Koneksi database ditolak: password Supabase di DATABASE_URL salah." },
        { status: 500 },
      );
    }
    return NextResponse.json(
      { error: "Database tidak dapat diakses. Periksa DATABASE_URL dan koneksi Supabase." },
      { status: 500 },
    );
  }

  const proto = req.headers.get("x-forwarded-proto") ?? req.nextUrl.protocol.replace(":", "");
  const res = NextResponse.json({ code: created.code, shortUrl: `${proto}://${host}/${created.code}`, url }, { status: 201 });
  if (isNewOwner) {
    res.cookies.set(OWNER_COOKIE, ownerId, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
  }
  return res;
}
