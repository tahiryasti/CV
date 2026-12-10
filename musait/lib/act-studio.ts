import "server-only";
import { randomUUID } from "node:crypto";
import { RESERVED_SLUGS, SLUG_RE, UUID_RE } from "./constants";
import { sql, withTransaction } from "./db";
import { guard, owner, seeOther } from "./request";
import { slugify } from "./slug";
import { addDays, isRealYmd, parseClock, todayYmd } from "./time";
import { asInt, cleanBlock, cleanLine, phoneDigits } from "./text";

const SLOT_MINUTES = new Set([15, 20, 30, 45, 60]);

export async function saveProfile(request: Request, form: URLSearchParams): Promise<Response> {
  return guard(request, "/panel/sayfa", async () => {
    const session = await owner(request);
    if (session instanceof Response) return session;
    const name = cleanLine(form.get("ad") ?? "", 80);
    const slug = slugify(form.get("slug") ?? "");
    const tagline = cleanLine(form.get("slogan") ?? "", 120);
    const about = cleanBlock(form.get("hakkinda") ?? "", 800);
    const phone = cleanLine(form.get("telefon") ?? "", 20);
    const address = cleanLine(form.get("adres") ?? "", 160);
    const slot = Number(form.get("aralik") ?? "");
    const autoConfirm = form.get("otomatik") === "1";
    if (name.length < 2) return seeOther(request, "/panel/sayfa?hata=ad");
    if (!SLUG_RE.test(slug) || slug.length < 3 || RESERVED_SLUGS.has(slug)) {
      return seeOther(request, "/panel/sayfa?hata=slug");
    }
    if (phone && (phoneDigits(phone).length < 10 || phoneDigits(phone).length > 15)) {
      return seeOther(request, "/panel/sayfa?hata=telefon");
    }
    if (!SLOT_MINUTES.has(slot)) return seeOther(request, "/panel/sayfa?hata=eksik");
    const taken = await sql<{ id: string }>(`select id from businesses where slug = $1 and id <> $2`, [
      slug,
      session.businessId,
    ]);
    if (taken.length > 0) return seeOther(request, "/panel/sayfa?hata=slug");
    const updated = await sql<{ id: string }>(
      `update businesses
       set name = $1, slug = $2, tagline = $3, about = $4, phone = $5, address = $6, slot_minutes = $7, auto_confirm = $8
       where id = $9 and account_id = $10
       returning id`,
      [name, slug, tagline, about, phone, address, slot, autoConfirm, session.businessId, session.accountId],
    );
    if (updated.length === 0) return seeOther(request, "/giris?hata=yetki");
    return seeOther(request, "/panel/sayfa?durum=kaydedildi");
  });
}

function parseDuration(value: string): number | null {
  if (!/^\d{1,3}$/.test(value)) return null;
  const duration = Number(value);
  if (duration < 10 || duration > 480) return null;
  return duration;
}

export async function saveService(request: Request, form: URLSearchParams): Promise<Response> {
  return guard(request, "/panel/hizmetler", async () => {
    const session = await owner(request);
    if (session instanceof Response) return session;
    const name = cleanLine(form.get("ad") ?? "", 60);
    const duration = parseDuration(form.get("sure") ?? "");
    const price = cleanLine(form.get("ucret") ?? "", 40);
    const id = form.get("id") ?? "";
    if ((form.get("ucret") ?? "").trim().length > 40) return seeOther(request, "/panel/hizmetler?hata=ucret");
    if (name.length < 2) return seeOther(request, "/panel/hizmetler?hata=ad");
    if (duration === null) return seeOther(request, "/panel/hizmetler?hata=sure");
    if (id) {
      if (!UUID_RE.test(id)) return seeOther(request, "/panel/hizmetler?hata=hizmet");
      const updated = await sql(
        `update services set name = $1, duration_minutes = $2, price_label = $3
         where id = $4 and business_id = $5 returning id`,
        [name, duration, price, id, session.businessId],
      );
      if (updated.length === 0) return seeOther(request, "/panel/hizmetler?hata=hizmet");
      return seeOther(request, "/panel/hizmetler?durum=kaydedildi");
    }
    const count = await sql<{ n: number }>(
      `select count(*)::int as n from services where business_id = $1 and active = true`,
      [session.businessId],
    );
    if (asInt(count[0]?.n) >= 20) return seeOther(request, "/panel/hizmetler?hata=limit");
    const sort = await sql<{ n: number }>(
      `select coalesce(max(sort_order), 0)::int as n from services where business_id = $1`,
      [session.businessId],
    );
    await sql(
      `insert into services (id, business_id, name, duration_minutes, price_label, sort_order) values ($1, $2, $3, $4, $5, $6)`,
      [randomUUID(), session.businessId, name, duration, price, asInt(sort[0]?.n) + 1],
    );
    return seeOther(request, "/panel/hizmetler?durum=kaydedildi");
  });
}

export async function closeService(request: Request, form: URLSearchParams): Promise<Response> {
  return guard(request, "/panel/hizmetler", async () => {
    const session = await owner(request);
    if (session instanceof Response) return session;
    const id = form.get("id") ?? "";
    if (!UUID_RE.test(id)) return seeOther(request, "/panel/hizmetler?hata=hizmet");
    await sql(`update services set active = false where id = $1 and business_id = $2`, [id, session.businessId]);
    return seeOther(request, "/panel/hizmetler?durum=silindi");
  });
}

export async function saveHours(request: Request, form: URLSearchParams): Promise<Response> {
  return guard(request, "/panel/saatler", async () => {
    const session = await owner(request);
    if (session instanceof Response) return session;
    const open = new Set(form.getAll("open"));
    const rows: { weekday: number; start: number; end: number }[] = [];
    for (const day of [0, 1, 2, 3, 4, 5, 6]) {
      if (!open.has(String(day))) continue;
      const start = parseClock(form.get(`bas-${day}`) ?? "");
      const end = parseClock(form.get(`bit-${day}`) ?? "");
      if (start === null || end === null || start >= end) return seeOther(request, "/panel/saatler?hata=saat");
      rows.push({ weekday: day, start, end });
    }
    const saved = await withTransaction(async (query) => {
      const owned = await query(`select id from businesses where id = $1 and account_id = $2 for update`, [
        session.businessId,
        session.accountId,
      ]);
      if (owned.length === 0) return false;
      await query(`delete from weekly_hours where business_id = $1`, [session.businessId]);
      for (const row of rows) {
        await query(
          `insert into weekly_hours (business_id, weekday, start_minute, end_minute) values ($1, $2, $3, $4)`,
          [session.businessId, row.weekday, row.start, row.end],
        );
      }
      return true;
    });
    if (!saved) return seeOther(request, "/giris?hata=yetki");
    return seeOther(request, "/panel/saatler?durum=kaydedildi");
  });
}

export async function addDayOff(request: Request, form: URLSearchParams): Promise<Response> {
  return guard(request, "/panel/saatler", async () => {
    const session = await owner(request);
    if (session instanceof Response) return session;
    const day = form.get("gun") ?? "";
    const today = todayYmd();
    if (!isRealYmd(day) || day < today || day > addDays(today, 365)) {
      return seeOther(request, "/panel/saatler?hata=gun");
    }
    const count = await sql<{ n: number }>(`select count(*)::int as n from day_offs where business_id = $1`, [
      session.businessId,
    ]);
    if (asInt(count[0]?.n) >= 90) return seeOther(request, "/panel/saatler?hata=limit");
    await sql(
      `insert into day_offs (business_id, day) values ($1, $2) on conflict do nothing`,
      [session.businessId, day],
    );
    return seeOther(request, "/panel/saatler?durum=izin");
  });
}

export async function removeDayOff(request: Request, form: URLSearchParams): Promise<Response> {
  return guard(request, "/panel/saatler", async () => {
    const session = await owner(request);
    if (session instanceof Response) return session;
    const day = form.get("gun") ?? "";
    if (!isRealYmd(day)) return seeOther(request, "/panel/saatler?hata=gun");
    await sql(`delete from day_offs where business_id = $1 and day = $2`, [session.businessId, day]);
    return seeOther(request, "/panel/saatler?durum=acildi");
  });
}
