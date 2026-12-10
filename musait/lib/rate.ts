import "server-only";
import { withTransaction } from "./db";
import { asInt } from "./text";

export async function allow(bucket: string, limit: number, windowSeconds: number): Promise<boolean> {
  return withTransaction(async (query) => {
    await query(`delete from rate_hits where created_at < now() - interval '2 days'`);
    const rows = await query<{ n: number }>(
      `select count(*)::int as n from rate_hits where bucket = $1 and created_at > now() - ($2::int * interval '1 second')`,
      [bucket, windowSeconds],
    );
    if (asInt(rows[0]?.n) >= limit) return false;
    await query(`insert into rate_hits (bucket) values ($1)`, [bucket]);
    return true;
  });
}
