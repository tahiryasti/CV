import "server-only";
import { randomUUID } from "node:crypto";
import { SLUG_RE, TOKEN_RE, UUID_RE } from "./constants";
import { sql, withTransaction } from "./db";
import { allow } from "./rate";
import { guard, owner, seeOther } from "./request";
import { hashToken, newToken } from "./session";
import { slotsForDay } from "./slots";
import { addDays, atMinute, candidateDays, isRealYmd, parseMinute } from "./time";
import { asBool, asDate, asInt, asText, cleanBlock, cleanLine, phoneDigits } from "./text";

function backToBook(request: Request, form: URLSearchParams, code: string): Response {
  const slug = form.get("slug") ?? "";
  if (!SLUG_RE.test(slug)) return seeOther(request, `/?hata=${code}`);
  const query = new URLSearchParams();
  const service = form.get("hizmet") ?? "";
  const day = form.get("gun") ?? "";
  if (UUID_RE.test(service)) query.set("hizmet", service);
  if (isRealYmd(day)) query.set("gun", day);
  query.set("hata", code);
  return seeOther(request, `/b/${slug}?${query.toString()}`);
}

export async function book(request: Request, form: URLSearchParams): Promise<Response> {
  const slug = form.get("slug") ?? "";
  const fallback = SLUG_RE.test(slug) ? `/b/${slug}` : "/";
  return guard(request, fallback, async () => {
    const name = cleanLine(form.get("ad") ?? "", 80);
    const phone = cleanLine(form.get("telefon") ?? "", 20);
    const digits = phoneDigits(phone);
    const note = cleanBlock(form.get("not") ?? "", 400);
    const serviceId = form.get("hizmet") ?? "";
    const day = form.get("gun") ?? "";
    const minute = parseMinute(form.get("dakika") ?? "");
    if (!SLUG_RE.test(slug)) return seeOther(request, "/?hata=eksik");
    if (name.length < 2) return backToBook(request, form, "ad");
    if (digits.length < 10 || digits.length > 15) return backToBook(request, form, "telefon");
    if ((form.get("not") ?? "").trim().length > 400) return backToBook(request, form, "not");
    if (!UUID_RE.test(serviceId) || !isRealYmd(day) || minute === null) return backToBook(request, form, "eksik");
    if (!candidateDays(new Date()).includes(day)) return backToBook(request, form, "gun");

    const businesses = await sql<{
      id: string;
      slot_minutes: unknown;
      is_demo: unknown;
    }>(`select id, slot_minutes, is_demo from businesses where slug = $1`, [slug]);
    const business = businesses[0];
    if (!business) return seeOther(request, "/?hata=hizmet");
    const services = await sql<{ id: string; duration_minutes: unknown; active: unknown }>(
      `select id, duration_minutes, active from services where id = $1 and business_id = $2`,
      [serviceId, business.id],
    );
    const service = services[0];
    if (!service || !asBool(service.active)) return backToBook(request, form, "hizmet");
    const duration = asInt(service.duration_minutes);
    if (!(await allow(`book:${business.id}:${digits}`, 4, 86_400))) return backToBook(request, form, "limit");
    if (!(await allow(`book-biz:${business.id}`, asBool(business.is_demo) ? 30 : 80, 3600))) {
      return backToBook(request, form, "limit");
    }

    const token = newToken();
    const result = await withTransaction(async (query) => {
      const locked = await query<{ auto_confirm: unknown; is_demo: unknown; slot_minutes: unknown }>(
        `select auto_confirm, is_demo, slot_minutes from businesses where id = $1 for update`,
        [business.id],
      );
      const row = locked[0];
      if (!row) return "hizmet" as const;
      if (asBool(row.is_demo)) {
        await query(
          `delete from bookings where business_id = $1 and created_at < now() - interval '12 hours'`,
          [business.id],
        );
        await query(
          `delete from bookings where id in (
             select id from bookings where business_id = $1 order by created_at desc offset 24
           )`,
          [business.id],
        );
      }
      const hours = await query<{ weekday: unknown; start_minute: unknown; end_minute: unknown }>(
        `select weekday, start_minute, end_minute from weekly_hours where business_id = $1`,
        [business.id],
      );
      const still = await query(`select id from services where id = $1 and business_id = $2 and active = true`, [
        service.id,
        business.id,
      ]);
      if (still.length === 0) return "hizmet" as const;
      const offs = await query<{ day: string }>(
        `select day from day_offs where business_id = $1 and day = $2`,
        [business.id, day],
      );
      const windowStart = atMinute(day, 0);
      const windowEnd = atMinute(addDays(day, 1), 0);
      const busyRows = await query<{ starts_at: unknown; ends_at: unknown }>(
        `select starts_at, ends_at from bookings
         where business_id = $1 and status <> 'cancelled' and starts_at < $2 and ends_at > $3`,
        [business.id, windowEnd.toISOString(), windowStart.toISOString()],
      );
      const slots = slotsForDay({
        ymd: day,
        now: new Date(),
        duration,
        step: asInt(row.slot_minutes),
        hours: hours.map((item) => ({
          weekday: asInt(item.weekday),
          start: asInt(item.start_minute),
          end: asInt(item.end_minute),
        })),
        dayOffs: offs.map((item) => asText(item.day).slice(0, 10)),
        busy: busyRows.map((item) => ({ start: asDate(item.starts_at), end: asDate(item.ends_at) })),
      });
      if (slots === "closed") return "kapali" as const;
      if (!slots.includes(minute)) return "dolu" as const;
      const starts = atMinute(day, minute);
      const ends = new Date(starts.getTime() + duration * 60_000);
      await query(
        `insert into bookings (
           id, business_id, service_id, guest_name, guest_phone, guest_note, starts_at, ends_at, status, manage_token_hash
         ) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [
          randomUUID(),
          business.id,
          service.id,
          name,
          phone,
          note,
          starts.toISOString(),
          ends.toISOString(),
          asBool(row.auto_confirm) ? "confirmed" : "pending",
          hashToken(token),
        ],
      );
      return "ok" as const;
    });
    if (result !== "ok") return backToBook(request, form, result);
    return seeOther(request, `/r/${token}`);
  });
}

export async function setStatus(request: Request, form: URLSearchParams): Promise<Response> {
  return guard(request, "/panel/randevular", async () => {
    const session = await owner(request);
    if (session instanceof Response) return session;
    const id = form.get("id") ?? "";
    const durum = form.get("durum") ?? "";
    if (!UUID_RE.test(id)) return seeOther(request, "/panel/randevular?hata=eksik");
    if (durum !== "confirmed" && durum !== "cancelled" && durum !== "done") {
      return seeOther(request, "/panel/randevular?hata=eksik");
    }
    const rows = await sql<{ status: string }>(`select status from bookings where id = $1 and business_id = $2`, [
      id,
      session.businessId,
    ]);
    const current = rows[0]?.status;
    if (!current) return seeOther(request, "/panel/randevular?hata=yetki");
    const allowed =
      (current === "pending" && (durum === "confirmed" || durum === "cancelled")) ||
      (current === "confirmed" && (durum === "done" || durum === "cancelled"));
    if (!allowed) return seeOther(request, "/panel/randevular?hata=eksik");
    await sql(`update bookings set status = $1 where id = $2 and business_id = $3`, [durum, id, session.businessId]);
    return seeOther(request, "/panel/randevular?durum=guncellendi");
  });
}

export async function cancelGuest(request: Request, form: URLSearchParams): Promise<Response> {
  const token = form.get("token") ?? "";
  const back = TOKEN_RE.test(token) ? `/r/${token}` : "/";
  return guard(request, back, async () => {
    if (!TOKEN_RE.test(token)) return seeOther(request, "/");
    const hash = hashToken(token);
    const rows = await sql<{ status: string }>(`select status from bookings where manage_token_hash = $1`, [hash]);
    const status = rows[0]?.status;
    if (!status) return seeOther(request, "/?hata=eksik");
    if (status === "pending" || status === "confirmed") {
      await sql(
        `update bookings set status = 'cancelled' where manage_token_hash = $1 and status in ('pending', 'confirmed')`,
        [hash],
      );
    }
    return seeOther(request, `/r/${token}`);
  });
}
