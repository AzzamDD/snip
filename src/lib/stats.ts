import { db } from "@/db";
import { clicks } from "@/db/schema";
import { desc, eq, sql, and, gte } from "drizzle-orm";

export type Bucket = { label: string | null; count: number };

export async function getLinkStats(linkId: number, days = 30) {
  const since = new Date(Date.now() - days * 86400_000);

  const group = async (col: typeof clicks.country | typeof clicks.device | typeof clicks.browser | typeof clicks.os | typeof clicks.referrer, limit = 8): Promise<Bucket[]> => {
    const rows = await db
      .select({ label: col, count: sql<number>`count(*)::int` })
      .from(clicks)
      .where(and(eq(clicks.linkId, linkId), gte(clicks.createdAt, since)))
      .groupBy(col)
      .orderBy(desc(sql`count(*)`))
      .limit(limit);
    return rows;
  };

  const [totals, daily, countries, devices, browsers, systems, referrers, recent] = await Promise.all([
    db
      .select({
        total: sql<number>`count(*)::int`,
        last24h: sql<number>`count(*) filter (where ${clicks.createdAt} > now() - interval '24 hours')::int`,
        bots: sql<number>`count(*) filter (where ${clicks.device} = 'bot')::int`,
        countries: sql<number>`count(distinct ${clicks.country})::int`,
      })
      .from(clicks)
      .where(eq(clicks.linkId, linkId)),
    db.execute<{ day: string; count: number }>(sql`
      select to_char(d::date, 'YYYY-MM-DD') as day,
             coalesce(c.cnt, 0)::int as count
      from generate_series(
        (now() at time zone 'utc')::date - ${days - 1}::int,
        (now() at time zone 'utc')::date,
        interval '1 day'
      ) as d
      left join (
        select (created_at at time zone 'utc')::date as day, count(*) as cnt
        from clicks
        where link_id = ${linkId}
        group by 1
      ) c on c.day = d::date
      order by d
    `),
    group(clicks.country, 10),
    group(clicks.device, 4),
    group(clicks.browser, 6),
    group(clicks.os, 6),
    group(clicks.referrer, 6),
    db
      .select()
      .from(clicks)
      .where(eq(clicks.linkId, linkId))
      .orderBy(desc(clicks.createdAt))
      .limit(10),
  ]);

  return {
    totals: totals[0],
    daily: daily.rows,
    countries,
    devices,
    browsers,
    systems,
    referrers,
    recent,
  };
}
