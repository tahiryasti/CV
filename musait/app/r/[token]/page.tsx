import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TOKEN_RE } from "../../../lib/constants";
import { bookingByToken } from "../../../lib/data";
import { statusLabel } from "../../../lib/messages";
import { hashToken } from "../../../lib/session";
import { formatClock, formatDay, istanbulStamp } from "../../../lib/time";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const metadata: Metadata = { title: "Randevun", robots: { index: false, follow: false } };

export default async function ManagePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!TOKEN_RE.test(token)) notFound();
  const booking = await bookingByToken(hashToken(token));
  if (!booking) notFound();
  const day = istanbulStamp(booking.startsAt).ymd;
  const canCancel = booking.status === "pending" || booking.status === "confirmed";
  return (
    <div className="book">
      <main id="icerik" className="sheet">
        <p className="eyebrow">{booking.businessName}</p>
        <h1>Randevun</h1>
        {booking.isDemo ? <p className="banner">Örnek kayıt. Bir gün içinde silinir.</p> : null}
        <p className="clock">
          {formatClock(booking.startsAt)}–{formatClock(booking.endsAt)}
        </p>
        <p>{formatDay(day)}</p>
        <p>
          {booking.serviceName} · <span className={`status ${booking.status}`}>{statusLabel(booking.status)}</span>
        </p>
        <p>{booking.guestName}</p>
        {booking.guestNote ? <p className="note">{booking.guestNote}</p> : null}
        {booking.status === "pending" ? <p>İşletme henüz onaylamadı. Bu sayfayı sakla.</p> : null}
        {booking.status === "confirmed" ? <p>Randevun kesin. Hatırlatma postası gitmez; bu sayfayı sakla.</p> : null}
        {booking.status === "cancelled" ? <p>Bu randevu iptal edildi.</p> : null}
        {booking.status === "done" ? <p>Bu randevu tamamlandı.</p> : null}
        {canCancel ? (
          <form action="/api/form" method="post">
            <input type="hidden" name="action" value="randevu-iptal" />
            <input type="hidden" name="token" value={token} />
            <button className="btn btn-danger" type="submit">
              Randevuyu iptal et
            </button>
          </form>
        ) : null}
        <p>
          <a className="text-link" href={`/b/${booking.slug}`}>
            Sayfaya dön
          </a>
        </p>
      </main>
    </div>
  );
}
