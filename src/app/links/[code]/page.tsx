import Link from "next/link";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { links } from "@/db/schema";
import { getOwnerId } from "@/lib/owner";
import { getLinkStats, type Bucket } from "@/lib/stats";
import { countryName, flagEmoji } from "@/lib/geo";
import { CopyButton } from "@/components/copy-button";
import { DeleteButton, DemoDataButton } from "@/components/link-actions";

export const dynamic = "force-dynamic";

const DEVICE_LABEL: Record<string, string> = { mobile: "📱 Mobile", desktop: "💻 Desktop", tablet: "📲 Tablet", bot: "🤖 Bot" };

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
      <h3 className="mb-4 text-sm font-semibold text-slate-300">{title}</h3>
      {children}
    </section>
  );
}

function BarList({ items, format }: { items: Bucket[]; format?: (l: string | null) => string }) {
  const total = items.reduce((s, i) => s + i.count, 0);
  const max = Math.max(1, ...items.map((i) => i.count));
  if (!items.length) return <p className="text-sm text-slate-500">Belum ada data.</p>;
  return (
    <ul className="space-y-3">
      {items.map((i) => (
        <li key={i.label ?? "null"}>
          <div className="mb-1 flex justify-between text-sm">
            <span className="truncate">{format ? format(i.label) : (i.label ?? "Langsung / tidak diketahui")}</span>
            <span className="tabular-nums text-slate-400">
              {i.count} <span className="text-slate-600">· {Math.round((i.count / total) * 100)}%</span>
            </span>
          </div>
          <div className="h-1.5 rounded-full bg-white/5">
            <div className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-fuchsia-500" style={{ width: `${(i.count / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
      <p className="text-xs uppercase tracking-wider text-slate-500">{label}</p>
      <p className="mt-2 text-3xl font-bold tabular-nums">{typeof value === "number" ? value.toLocaleString("id-ID") : value}</p>
    </div>
  );
}

export default async function LinkAnalyticsPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const ownerId = await getOwnerId();
  if (!ownerId) notFound();

  const [link] = await db
    .select()
    .from(links)
    .where(and(eq(links.code, code), eq(links.ownerId, ownerId)))
    .limit(1);
  if (!link) notFound();

  const h = await headers();
  const short = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}/${link.code}`;
  const s = await getLinkStats(link.id, 30);
  const maxDaily = Math.max(1, ...s.daily.map((d) => d.count));
  const rangeTotal = s.daily.reduce((a, d) => a + d.count, 0);

  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      <Link href="/" className="text-sm text-slate-400 hover:text-white">
        ← Semua link
      </Link>

      <header className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold">
            <a href={short} target="_blank" className="text-indigo-300 hover:underline">
              /{link.code}
            </a>
          </h1>
          <p className="mt-1 max-w-xl truncate text-sm text-slate-500" title={link.url}>
            → {link.url}
          </p>
        </div>
        <div className="flex gap-2">
          <CopyButton text={short} />
          <DemoDataButton code={link.code} />
          <DeleteButton code={link.code} redirectTo="/" />
        </div>
      </header>

      <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Total klik" value={s.totals.total} />
        <Stat label="24 jam terakhir" value={s.totals.last24h} />
        <Stat label="Negara" value={s.totals.countries} />
        <Stat label="Klik bot" value={s.totals.bots} />
      </div>

      <div className="mt-6">
        <Card title={`Klik per hari — 30 hari terakhir (${rangeTotal})`}>
          <div className="flex h-44 items-end gap-1">
            {s.daily.map((d) => (
              <div key={d.day} className="group relative flex h-full flex-1 items-end">
                <div
                  className="w-full rounded-t bg-indigo-500/80 transition group-hover:bg-fuchsia-400"
                  style={{ height: d.count ? `${Math.max(4, (d.count / maxDaily) * 100)}%` : "2px", opacity: d.count ? 1 : 0.25 }}
                />
                <span className="pointer-events-none absolute -top-7 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded bg-slate-800 px-2 py-1 text-[10px] opacity-0 group-hover:opacity-100">
                  {d.day}: {d.count}
                </span>
              </div>
            ))}
          </div>
          <div className="mt-2 flex justify-between text-[10px] text-slate-600">
            <span>{s.daily[0]?.day}</span>
            <span>{s.daily[s.daily.length - 1]?.day}</span>
          </div>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <Card title="🌍 Negara">
          <BarList items={s.countries} format={(c) => `${flagEmoji(c)} ${countryName(c)}`} />
        </Card>
        <Card title="Device">
          <BarList items={s.devices} format={(d) => DEVICE_LABEL[d ?? ""] ?? d ?? "-"} />
        </Card>
        <Card title="Browser">
          <BarList items={s.browsers} />
        </Card>
        <Card title="Sistem operasi">
          <BarList items={s.systems} />
        </Card>
        <Card title="Sumber trafik (referrer)">
          <BarList items={s.referrers} />
        </Card>
        <Card title="Klik terbaru">
          {s.recent.length === 0 ? (
            <p className="text-sm text-slate-500">Belum ada klik. Buka link pendeknya atau klik “+ 150 klik demo”.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {s.recent.map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-3">
                  <span className="truncate">
                    {flagEmoji(c.country)} {c.city ? `${c.city}, ` : ""}
                    {countryName(c.country)}
                  </span>
                  <span className="shrink-0 text-xs text-slate-500">
                    {c.device} · {c.browser} · {c.createdAt.toLocaleString("id-ID", { dateStyle: "short", timeStyle: "short" })}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </main>
  );
}
