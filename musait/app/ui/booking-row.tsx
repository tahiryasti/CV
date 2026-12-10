import { statusLabel } from "../../lib/messages";
import { formatClock } from "../../lib/time";
import { telHref } from "../../lib/text";
import type { Booking } from "../../lib/types";

export function BookingRow({ booking }: { booking: Booking }) {
  const tel = telHref(booking.guestPhone);
  return (
    <article className="booking">
      <div>
        <p className="clock">{formatClock(booking.startsAt)}</p>
        <p className="who">{booking.guestName}</p>
        <p className="muted">
          {booking.serviceName}
          {tel ? " · " : null}
          {tel ? (
            <a className="text-link" href={tel}>
              {booking.guestPhone}
            </a>
          ) : (
            booking.guestPhone
          )}
        </p>
        {booking.guestNote ? <p className="note">{booking.guestNote}</p> : null}
      </div>
      <div className="booking-side">
        <span className={`status ${booking.status}`}>{statusLabel(booking.status)}</span>
        <OwnerActions id={booking.id} status={booking.status} />
      </div>
    </article>
  );
}

function OwnerActions({ id, status }: { id: string; status: string }) {
  if (status !== "pending" && status !== "confirmed") return null;
  return (
    <div className="row-actions">
      {status === "pending" ? (
        <form action="/api/form" method="post">
          <input type="hidden" name="action" value="randevu-durum" />
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="durum" value="confirmed" />
          <button className="btn btn-ink" type="submit">
            Onayla
          </button>
        </form>
      ) : (
        <form action="/api/form" method="post">
          <input type="hidden" name="action" value="randevu-durum" />
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="durum" value="done" />
          <button className="btn btn-line" type="submit">
            Geldi
          </button>
        </form>
      )}
      <form action="/api/form" method="post">
        <input type="hidden" name="action" value="randevu-durum" />
        <input type="hidden" name="id" value={id} />
        <input type="hidden" name="durum" value="cancelled" />
        <button className="btn btn-danger" type="submit">
          İptal
        </button>
      </form>
    </div>
  );
}
