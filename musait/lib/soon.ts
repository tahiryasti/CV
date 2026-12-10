import "server-only";
import { businessBySlug, dayOffs, hoursFor, servicesFor } from "./data";
import { sql } from "./db";
import { firstOpening, openingPhrase, shareLine } from "./opening";
import { slotsForDay } from "./slots";
import { addDays, atMinute, candidateDays, todayYmd } from "./time";
import { asDate } from "./text";

export async function soonestShare(slug: string): Promise<string | null> {
  const business = await businessBySlug(slug);
  if (!business || business.isDemo) return null;
  const service = (await servicesFor(business.id, true))[0];
  if (!service) return "Boş saatleri buradan seç:";
  const now = new Date();
  const days = candidateDays(now);
  const first = days[0];
  const last = days[days.length - 1];
  if (!first || !last) return "Boş saatleri buradan seç:";
  const hours = await hoursFor(business.id);
  const offs = await dayOffs(business.id, first, last);
  const busyRows = await sql<{ starts_at: unknown; ends_at: unknown }>(
    `select starts_at, ends_at from bookings
     where business_id = $1 and status <> 'cancelled' and starts_at < $2 and ends_at > $3`,
    [business.id, atMinute(addDays(last, 1), 0).toISOString(), atMinute(first, 0).toISOString()],
  );
  const busy = busyRows.map((row) => ({ start: asDate(row.starts_at), end: asDate(row.ends_at) }));
  const opening = firstOpening(days, (day) =>
    slotsForDay({
      ymd: day,
      now,
      duration: service.durationMinutes,
      step: business.slotMinutes,
      hours,
      dayOffs: offs,
      busy,
    }),
  );
  if (!opening) return "Bu iki haftada boş saat yok. Sayfan burada:";
  return shareLine(openingPhrase(opening.ymd, opening.minute, todayYmd(now)), service.name);
}
