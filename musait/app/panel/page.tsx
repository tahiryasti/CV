import { listBookings } from "../../lib/data";
import { istanbulStamp, formatDay } from "../../lib/time";
import { one } from "../../lib/text";
import { currentSession } from "../../lib/viewer";
import { BookingRow } from "../ui/booking-row";
import { Flash } from "../ui/flash";

export const dynamic = "force-dynamic";

export default async function PanelHome({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await currentSession();
  const sp = await searchParams;
  const bookings = await listBookings(session.businessId, "pencere");
  const today = new Date();
  const todayKey = istanbulStamp(today).ymd;
  const todayCount = bookings.filter((booking) => istanbulStamp(booking.startsAt).ymd === todayKey).length;
  const pending = bookings.filter((booking) => booking.status === "pending").length;
  const groups = new Map<string, typeof bookings>();
  for (const booking of bookings) {
    const key = istanbulStamp(booking.startsAt).ymd;
    const list = groups.get(key) ?? [];
    list.push(booking);
    groups.set(key, list);
  }
  return (
    <main id="icerik">
      <h1>Bugün</h1>
      <Flash hata={one(sp.hata)} durum={one(sp.durum)} />
      <div className="statrow">
        <div className="stat">
          <b>{todayCount}</b>
          <span>bugün</span>
        </div>
        <div className="stat">
          <b>{pending}</b>
          <span>onay bekleyen</span>
        </div>
        <div className="stat">
          <b>{bookings.length}</b>
          <span>önümüzdeki 14 gün</span>
        </div>
      </div>
      {bookings.length === 0 ? (
        <p>Bu iki hafta boş. Linkini paylaşınca randevular burada durur.</p>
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
