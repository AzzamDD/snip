import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { clicks, links } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { OWNER_COOKIE } from "@/lib/owner";

export const dynamic = "force-dynamic";

const pick = <T,>(items: [T, number][]): T => {
  const total = items.reduce((s, [, w]) => s + w, 0);
  let r = Math.random() * total;
  for (const [v, w] of items) {
    r -= w;
    if (r <= 0) return v;
  }
  return items[0][0];
};

/** Membuat data klik palsu supaya dashboard bisa didemokan tanpa trafik asli. */
export async function POST(req: NextRequest, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;
  const ownerId = req.cookies.get(OWNER_COOKIE)?.value;
  if (!ownerId) return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });

  const [link] = await db
    .select()
    .from(links)
    .where(and(eq(links.code, code), eq(links.ownerId, ownerId)))
    .limit(1);
  if (!link) return NextResponse.json({ error: "Link tidak ditemukan." }, { status: 404 });

  const rows = Array.from({ length: 150 }, () => {
    const device = pick<"mobile" | "desktop" | "tablet">([["mobile", 55], ["desktop", 38], ["tablet", 7]]);
    const os =
      device === "desktop"
        ? pick([["Windows", 55], ["macOS", 30], ["Linux", 15]] as [string, number][])
        : pick([["Android", 60], ["iOS", 40]] as [string, number][]);
    const browser =
      os === "iOS" || os === "macOS"
        ? pick([["Safari", 60], ["Chrome", 35], ["Firefox", 5]] as [string, number][])
        : pick([["Chrome", 65], ["Edge", 12], ["Firefox", 10], ["Samsung Internet", 8], ["Opera", 5]] as [string, number][]);
    const [country, city] = pick<[string, string]>([
      [["ID", "Jakarta"], 38],
      [["ID", "Surabaya"], 10],
      [["MY", "Kuala Lumpur"], 9],
      [["SG", "Singapore"], 8],
      [["US", "New York"], 11],
      [["JP", "Tokyo"], 6],
      [["DE", "Berlin"], 5],
      [["BR", "São Paulo"], 4],
      [["IN", "Mumbai"], 5],
      [["AU", "Sydney"], 4],
    ]);
    const referrer = pick<string | null>([
      [null, 30],
      ["twitter.com", 20],
      ["instagram.com", 18],
      ["linkedin.com", 14],
      ["t.co", 8],
      ["google.com", 10],
    ]);
    // lebih banyak klik di hari-hari terakhir
    const ageDays = Math.floor(Math.pow(Math.random(), 1.8) * 30);
    const createdAt = new Date(Date.now() - ageDays * 86400_000 - Math.random() * 86400_000);
    return { linkId: link.id, createdAt: createdAt > new Date() ? new Date() : createdAt, country, city, device, os, browser, referrer };
  });

  await db.insert(clicks).values(rows);
  return NextResponse.json({ ok: true, added: rows.length });
}
