"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function DeleteButton({ code, redirectTo }: { code: string; redirectTo?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      disabled={busy}
      onClick={async () => {
        if (!confirm(`Hapus link /${code} beserta semua data kliknya?`)) return;
        setBusy(true);
        await fetch(`/api/links/${code}`, { method: "DELETE" });
        if (redirectTo) router.push(redirectTo);
        router.refresh();
        setBusy(false);
      }}
      className="rounded-lg bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
    >
      Hapus
    </button>
  );
}

export function DemoDataButton({ code }: { code: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await fetch(`/api/links/${code}/demo`, { method: "POST" });
        router.refresh();
        setBusy(false);
      }}
      className="rounded-lg bg-indigo-500/20 px-3 py-1.5 text-xs font-medium text-indigo-200 transition hover:bg-indigo-500/30 disabled:opacity-50"
    >
      {busy ? "Membuat…" : "+ 150 klik demo"}
    </button>
  );
}
