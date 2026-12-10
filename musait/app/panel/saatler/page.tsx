import { dayOffs, hoursFor } from "../../../lib/data";
import { WEEKDAYS } from "../../../lib/messages";
import { addDays, formatDay, labelMinute, todayYmd } from "../../../lib/time";
import { one } from "../../../lib/text";
import { currentSession } from "../../../lib/viewer";
import { Field } from "../../ui/field";
import { Flash } from "../../ui/flash";

export const dynamic = "force-dynamic";

export default async function HoursPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await currentSession();
  const sp = await searchParams;
  const hours = await hoursFor(session.businessId);
  const today = todayYmd();
  const offs = await dayOffs(session.businessId, today, addDays(today, 365));
  return (
    <main id="icerik">
      <h1>Saatler</h1>
      <p className="muted">Türkiye saati. İşaretli günler açıktır.</p>
      <Flash hata={one(sp.hata)} durum={one(sp.durum)} />
      <form action="/api/form" method="post">
        <input type="hidden" name="action" value="saatler" />
        {WEEKDAYS.map((day) => {
          const row = hours.find((item) => item.weekday === day.day);
          return (
            <div className="hour-row" key={day.day}>
              <label className="check">
                <input type="checkbox" name="open" value={day.day} defaultChecked={Boolean(row)} />
                {day.label}
              </label>
              <input type="time" name={`bas-${day.day}`} step={300} defaultValue={row ? labelMinute(row.start) : "09:00"} />
              <input type="time" name={`bit-${day.day}`} step={300} defaultValue={row ? labelMinute(row.end) : "18:00"} />
            </div>
          );
        })}
        <button className="btn btn-ink" type="submit">
          Saatleri kaydet
        </button>
      </form>
      <h2>Kapalı günler</h2>
      {offs.length === 0 ? <p>Kapalı gün yok.</p> : null}
      {offs.map((day) => (
        <form className="hour-row" key={day} action="/api/form" method="post">
          <input type="hidden" name="action" value="izin-sil" />
          <input type="hidden" name="gun" value={day} />
          <span>{formatDay(day)}</span>
          <button className="btn btn-line" type="submit">
            Aç
          </button>
        </form>
      ))}
      <form className="form" action="/api/form" method="post">
        <input type="hidden" name="action" value="izin" />
        <Field label="Kapatılacak gün">
          <input type="date" name="gun" required />
        </Field>
        <button className="btn btn-line" type="submit">
          Günü kapat
        </button>
      </form>
    </main>
  );
}
