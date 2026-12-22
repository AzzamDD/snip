import Link from "next/link";
import { headers } from "next/headers";
import { db } from "@/db";
import { clicks, links } from "@/db/schema";
import { desc, eq, sql } from "drizzle-orm";
import { getOwnerId } from "@/lib/owner";
import { ShortenForm } from "@/components/shorten-form";
import { CopyButton } from "@/components/copy-button";
import { DeleteButton } from "@/components/link-actions";

export const dynamic = "force-dynamic";

export default async function HomePage({ searchParams }: { searchParams: Promise<{ notfound?: string }> }) {
  const { notfound } = await searchParams;
  const ownerId = await getOwnerId();
  const h = await headers();
  const host = h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "http";

  const rows = ownerId
    ? await db
        .select({
          code: links.code,
          url: links.url,
          createdAt: links.createdAt,
          clicks: sql<number>`count(${clicks.id})::int`,
        })
        .from(links)
        .leftJoin(clicks, eq(clicks.linkId, links.id))
        .where(eq(links.ownerId, ownerId))
        .groupBy(links.id)
        .orderBy(desc(links.createdAt))
        .limit(50)
    : [];

  return (
    <main className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[480px] bg-[radial-gradient(60%_60%_at_50%_0%,rgba(99,102,241,0.35),transparent)]" />
      <div className="relative mx-auto max-w-4xl px-6 py-16">
        <nav className="mb-16 flex items-center justify-between">
          <span className="text-xl font-bold tracking-tight">
            snip<span className="text-indigo-400">.</span>
          </span>
          <span className="rounded-full border border-white/10 px-3 py-1 text-xs text-slate-400">Next.js · PostgreSQL · Drizzle</span>
        </nav>

        <header className="mb-10 text-center">
          <h1 className="text-4xl font-bold leading-tight tracking-tight sm:text-6xl">
            Perpendek link.
            <br />
            <span className="bg-gradient-to-r from-indigo-400 to-fuchsia-400 bg-clip-text text-transparent">Pantau setiap klik.</span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-slate-400">
            Lihat berapa kali link diklik, dari negara mana, dan pakai device apa — semua dalam satu dashboard.
          </p>
        </header>

        {notfound && (
          <p className="mb-4 rounded-lg bg-amber-500/10 px-4 py-2 text-center text-sm text-amber-200">
            Link <code className="font-mono">/{notfound}</code> tidak ditemukan.
          </p>
        )}

        <ShortenForm />

        <section className="mt-14">
          <h2 className="mb-4 text-lg font-semibold">Link kamu</h2>
          {rows.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/10 p-10 text-center text-sm text-slate-500">
              Belum ada link. Buat yang pertama di atas ☝️
            </div>
          ) : (
            <ul className="divide-y divide-white/5 overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03]">
              {rows.map((r) => {
                const short = `${proto}://${host}/${r.code}`;
                return (
                  <li key={r.code} className="flex flex-wrap items-center gap-4 px-5 py-4">
                    <div className="min-w-0 flex-1">
                      <Link href={`/links/${r.code}`} className="font-semibold text-indigo-300 hover:underline">
                        /{r.code}
                      </Link>
                      <p className="truncate text-xs text-slate-500" title={r.url}>
                        {r.url}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold tabular-nums">{r.clicks.toLocaleString("id-ID")}</p>
                      <p className="text-[10px] uppercase tracking-wider text-slate-500">klik</p>
                    </div>
                    <div className="flex gap-2">
                      <CopyButton text={short} />
                      <Link href={`/links/${r.code}`} className="rounded-lg bg-white/10 px-3 py-1.5 text-xs font-medium hover:bg-white/20">
                        Analytics
                      </Link>
                      <DeleteButton code={r.code} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
