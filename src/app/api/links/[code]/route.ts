import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { links } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { OWNER_COOKIE } from "@/lib/owner";

export const dynamic = "force-dynamic";

export async function DELETE(req: NextRequest, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;
  const ownerId = req.cookies.get(OWNER_COOKIE)?.value;
  if (!ownerId) return NextResponse.json({ error: "Tidak diizinkan." }, { status: 403 });

  const deleted = await db
    .delete(links)
    .where(and(eq(links.code, code), eq(links.ownerId, ownerId)))
    .returning({ id: links.id });

  if (!deleted.length) return NextResponse.json({ error: "Link tidak ditemukan." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
