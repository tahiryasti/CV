import { knownCounter, MAX_COUNTERS } from "./lane";
import { asInt } from "./text";

export type Sql = <T = Record<string, unknown>>(text: string, params?: unknown[]) => Promise<T[]>;

export async function takeSlot(
  query: Sql,
  bucket: string,
  limit: number,
  windowSeconds: number,
  maxRows = MAX_COUNTERS,
): Promise<boolean> {
  if (!knownCounter(bucket) || limit < 1 || limit > 100 || windowSeconds < 1 || windowSeconds > 86_400) return false;
  for (let attempt = 0; attempt < 2; attempt++) {
    const rows = await query<{ hits: number; fresh: number }>(
      `select hits::int as hits,
              case when window_start > now() - ($2::int * interval '1 second') then 1 else 0 end as fresh
       from rate_counters where bucket = $1 for update`,
      [bucket, windowSeconds],
    );
    const row = rows[0];
    if (!row) {
      const counted = await query<{ n: number }>(`select count(*)::int as n from rate_counters`);
      if (asInt(counted[0]?.n) >= maxRows) return false;
      const inserted = await query<{ bucket: string }>(
        `insert into rate_counters (bucket, window_start, hits) values ($1, now(), 1)
         on conflict (bucket) do nothing
         returning bucket`,
        [bucket],
      );
      if (inserted.length > 0) return true;
      continue;
    }
    if (asInt(row.fresh) !== 1) {
      await query(`update rate_counters set window_start = now(), hits = 1 where bucket = $1`, [bucket]);
      return true;
    }
    if (asInt(row.hits) >= limit) return false;
    await query(`update rate_counters set hits = hits + 1 where bucket = $1`, [bucket]);
    return true;
  }
  return false;
}
