"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { CopyButton } from "./copy-button";

export function ShortenForm() {
  const router = useRouter();
  const [url, setUrl] = useState("");
  const [alias, setAlias] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ code: string; shortUrl: string } | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch("/api/links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url, alias }),
      });
      const text = await res.text();
      let data: { code?: string; shortUrl?: string; error?: string } = {};
      if (text) {
        try {
          data = JSON.parse(text);
        } catch {
          throw new Error("Server mengembalikan respons yang tidak valid.");
        }
      }
      if (!res.ok) throw new Error(data.error ?? "Terjadi kesalahan.");
      if (!data.code || !data.shortUrl) {
        throw new Error("Respons server tidak berisi link yang valid.");
      }
      setResult({ code: data.code, shortUrl: data.shortUrl });
      setUrl("");
      setAlias("");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full">
      <form onSubmit={onSubmit} className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-white/5 p-3 backdrop-blur sm:flex-row">
        <input
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="Tempel link panjang di sini… https://contoh.com/artikel/panjang"
          className="min-w-0 flex-1 rounded-xl bg-slate-900/80 px-4 py-3 text-sm outline-none ring-1 ring-white/10 placeholder:text-slate-500 focus:ring-indigo-400"
          required
        />
        <input
          value={alias}
          onChange={(e) => setAlias(e.target.value)}
          placeholder="alias (opsional)"
          maxLength={32}
          className="rounded-xl bg-slate-900/80 px-4 py-3 text-sm outline-none ring-1 ring-white/10 placeholder:text-slate-500 focus:ring-indigo-400 sm:w-44"
        />
        <button
          disabled={loading}
          className="rounded-xl bg-indigo-500 px-6 py-3 text-sm font-semibold text-white transition hover:bg-indigo-400 disabled:opacity-60"
        >
          {loading ? "Memproses…" : "Perpendek"}
        </button>
      </form>

      {error && <p className="mt-3 rounded-lg bg-rose-500/10 px-4 py-2 text-sm text-rose-300">{error}</p>}

      {result && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3">
          <div className="min-w-0">
            <p className="text-xs text-emerald-300">Link pendek siap 🎉</p>
            <a href={result.shortUrl} target="_blank" className="truncate text-base font-semibold text-emerald-200 hover:underline">
              {result.shortUrl}
            </a>
          </div>
          <div className="flex gap-2">
            <CopyButton text={result.shortUrl} />
            <Link href={`/links/${result.code}`} className="rounded-lg bg-white/10 px-3 py-1.5 text-xs font-medium hover:bg-white/20">
              Lihat analytics →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
