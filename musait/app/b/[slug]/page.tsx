import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SLUG_RE } from "../../../lib/constants";
import { sql } from "../../../lib/db";
import { businessBySlug, dayOffs, hoursFor, servicesFor } from "../../../lib/data";
import { firstOpening, openingPhrase } from "../../../lib/opening";
import { slotsForDay } from "../../../lib/slots";
import { addDays, atMinute, candidateDays, formatChip, formatDay, labelMinute, todayYmd } from "../../../lib/time";
import { asDate, one, telHref } from "../../../lib/text";
import { Flash } from "../../ui/flash";
import { Field } from "../../ui/field";
import { SiteFooter, SiteHeader } from "../../ui/site";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  if (!SLUG_RE.test(slug)) return { title: "Sayfa yok" };
  const business = await businessBySlug(slug);
  if (!business) return { title: "Sayfa yok" };
  return {
    title: business.name,
    description: business.tagline || `${business.name} randevu sayfası`,
    robots: business.isDemo ? { index: false, follow: false } : undefined,
  };
}

export default async function BookingPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { slug } = await params;
  if (!SLUG_RE.test(slug)) notFound();
  const business = await businessBySlug(slug);
  if (!business) notFound();
  const sp = await searchParams;
  const services = await servicesFor(business.id, true);
  const now = new Date();
  const days = candidateDays(now);
  const first = days[0];
  const last = days[days.length - 1];
  if (!first || !last) notFound();
  const hours = await hoursFor(business.id);
  const offs = await dayOffs(business.id, first, last);
  const busyRows = await sql<{ starts_at: unknown; ends_at: unknown }>(
    `select starts_at, ends_at from bookings
     where business_id = $1 and status <> 'cancelled' and starts_at < $2 and ends_at > $3`,
    [business.id, atMinute(addDays(last, 1), 0).toISOString(), atMinute(first, 0).toISOString()],
  );
  const busy = busyRows.map((row) => ({ start: asDate(row.starts_at), end: asDate(row.ends_at) }));
  const requestedService = one(sp.hizmet);
  const service = services.find((item) => item.id === requestedService) ?? services[0];
  const daySlots = new Map<string, number[] | "closed">();
  for (const day of days) {
    daySlots.set(
      day,
      service
        ? slotsForDay({
            ymd: day,
            now,
            duration: service.durationMinutes,
            step: business.slotMinutes,
            hours,
            dayOffs: offs,
            busy,
          })
        : "closed",
    );
  }
  const requestedDay = one(sp.gun);
  const firstOpen = days.find((day) => daySlots.get(day) !== "closed");
  const firstBookable = days.find((day) => {
    const state = daySlots.get(day);
    return Array.isArray(state) && state.length > 0;
  });
  const selectedDay =
    requestedDay && days.includes(requestedDay) ? requestedDay : firstBookable ?? firstOpen ?? first;
  const slots = daySlots.get(selectedDay) ?? "closed";
  const next = service ? firstOpening(days, (day) => daySlots.get(day)) : null;
  const tel = telHref(business.phone);

  return (
    <div className="book">
      <SiteHeader />
      <main id="icerik">
        {business.isDemo ? (
          <p className="banner">Örnek sayfa. Gerçek bir işletme değil. Kayıtlar bir gün içinde silinir.</p>
        ) : null}
        <p className="eyebrow">Randevu</p>
        <h1>{business.name}</h1>
        {business.tagline ? <p>{business.tagline}</p> : null}
        {business.about ? <p className="about">{business.about}</p> : null}
        {business.address ? <p className="muted">{business.address}</p> : null}
        {tel ? (
          <p>
            <a className="text-link" href={tel}>
              {business.phone}
            </a>
          </p>
        ) : null}
        <Flash hata={one(sp.hata)} />
        {services.length === 0 || !service ? (
          <p>Bu sayfa henüz randevu açmadı.</p>
        ) : (
          <>
            {next ? (
              <p className="next-open">
                En yakın boşluk:{" "}
                <a href={`/b/${slug}?hizmet=${service.id}&gun=${next.ymd}`}>
                  {openingPhrase(next.ymd, next.minute, todayYmd(now))} · {service.name}
                </a>
              </p>
            ) : (
              <p className="next-open">Bu iki haftada boş saat yok.</p>
            )}
            <h2>Hizmet</h2>
            <nav className="choices" aria-label="Hizmet seç">
              {services.map((item) => (
                <a
                  key={item.id}
                  className={item.id === service.id ? "choice on" : "choice"}
                  href={`/b/${slug}?hizmet=${item.id}&gun=${selectedDay}`}
                  aria-current={item.id === service.id ? "true" : undefined}
                >
                  <strong>{item.name}</strong>
                  <span>
                    {item.durationMinutes} dk{item.priceLabel ? ` · ${item.priceLabel}` : ""}
                  </span>
                </a>
              ))}
            </nav>
            <h2>Gün</h2>
            <nav className="day-strip" aria-label="Gün seç">
              {days.map((day) => {
                const chip = formatChip(day);
                const state = daySlots.get(day);
                return (
                  <a
                    key={day}
                    className={day === selectedDay ? "chip on" : "chip"}
                    href={`/b/${slug}?hizmet=${service.id}&gun=${day}`}
                    aria-current={day === selectedDay ? "true" : undefined}
                  >
                    <small>{chip.week}</small>
                    <b>{chip.day}</b>
                    <small>{state === "closed" ? "kapalı" : state && state.length > 0 ? "açık" : "dolu"}</small>
                  </a>
                );
              })}
            </nav>
            <h2>{formatDay(selectedDay)}</h2>
            {slots === "closed" ? <p>Bu gün kapalı.</p> : null}
            {slots !== "closed" && slots.length === 0 ? (
              <p>{selectedDay === first ? "Bugün için uygun saat kalmadı." : "Bu günün saatleri dolu."}</p>
            ) : null}
            {slots !== "closed" && slots.length > 0 ? (
              <form className="form" action="/api/form" method="post">
                <input type="hidden" name="action" value="randevu" />
                <input type="hidden" name="slug" value={slug} />
                <input type="hidden" name="hizmet" value={service.id} />
                <input type="hidden" name="gun" value={selectedDay} />
                <fieldset className="slots">
                  <legend className="muted">Saat</legend>
                  <div className="slot-grid">
                    {slots.map((minute) => (
                      <label className="slot" key={minute}>
                        <input
                          type="radio"
                          name="dakika"
                          value={minute}
                          required
                          defaultChecked={next?.ymd === selectedDay && next.minute === minute}
                        />
                        <span>{labelMinute(minute)}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
                <Field label="Adın">
                  <input name="ad" autoComplete="name" required minLength={2} maxLength={80} />
                </Field>
                <Field label="Telefon">
                  <input name="telefon" type="tel" autoComplete="tel" required maxLength={20} />
                </Field>
                <Field label="Not" hint="İstersen boş bırak.">
                  <textarea name="not" maxLength={400} />
                </Field>
                <button className="btn btn-ink" type="submit">
                  {business.autoConfirm ? "Randevuyu al" : "İstek gönder"}
                </button>
                <p className="muted">
                  Ödeme bu sayfada alınmaz. Onay ekranda kalır, e-posta gitmez.
                  {business.autoConfirm ? "" : " İşletme onaylayınca randevu kesinleşir."}
                </p>
              </form>
            ) : null}
          </>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
