import { listBookings } from "../../../lib/data";
import { formatDay, istanbulStamp } from "../../../lib/time";
import { one } from "../../../lib/text";
import { currentSession } from "../../../lib/viewer";
import { BookingRow } from "../../ui/booking-row";
import { Flash } from "../../ui/flash";

export const dynamic = "force-dynamic";

const FILTERS = [
  ["gelecek", "Gelecek"],
  ["gecmis", "Geçmiş"],
  ["iptal", "İptal"],
] as const;

export default async function BookingsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await currentSession();
  const sp = await searchParams;
  const asked = one(sp.gor);
  const mode = asked === "gecmis" || asked === "iptal" ? asked : "gelecek";
  const bookings = await listBookings(session.businessId, mode);
  const groups = new Map<string, typeof bookings>();
  for (const booking of bookings) {
    const key = istanbulStamp(booking.startsAt).ymd;
    const list = groups.get(key) ?? [];
    list.push(booking);
    groups.set(key, list);
  }
  return (
    <main id="icerik">
      <h1>Randevular</h1>
      <Flash hata={one(sp.hata)} durum={one(sp.durum)} />
      <nav className="filters" aria-label="Süz">
        {FILTERS.map(([id, label]) => (
          <a key={id} href={`/panel/randevular?gor=${id}`} aria-current={mode === id ? "page" : undefined}>
            {label}
          </a>
        ))}
      </nav>
      {bookings.length === 0 ? (
        <p>Bu listede kayıt yok.</p>
      ) : (
        Array.from(groups, ([day, items]) => (
          <section className="day-group" key={day}>
            <h2>{formatDay(day)}</h2>
            {items.map((booking) => (
              <BookingRow key={booking.id} booking={booking} />
            ))}
          </section>
        ))
      )}
    </main>
  );
}
