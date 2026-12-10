import "server-only";
import { randomBytes } from "node:crypto";
import { RESERVED_SLUGS, SLUG_RE } from "./constants";
import { sql } from "./db";
import { hashToken } from "./session";
import { addDays, atMinute, todayYmd } from "./time";
import { asBool, asDate, asInt, asText } from "./text";
import type { Booking, Business, HoursRow, ManagedBooking, Service, Session } from "./types";

type BookingRow = {
  id: string;
  service_name: string;
  guest_name: string;
  guest_phone: string;
  guest_note: string;
  starts_at: unknown;
  ends_at: unknown;
  status: string;
  business_name?: string;
  slug?: string;
  is_demo?: unknown;
};

function asStatus(value: string): Booking["status"] {
  if (value === "pending" || value === "confirmed" || value === "cancelled" || value === "done") return value;
  return "pending";
}

function mapBusiness(row: {
  id: string;
  account_id: string;
  name: string;
  slug: string;
  tagline: string;
  about: string;
  phone: string;
  address: string;
  slot_minutes: unknown;
  auto_confirm: unknown;
  is_demo: unknown;
}): Business {
  return {
    id: row.id,
    accountId: row.account_id,
    name: row.name,
    slug: row.slug,
    tagline: row.tagline,
    about: row.about,
    phone: row.phone,
    address: row.address,
    slotMinutes: asInt(row.slot_minutes),
    autoConfirm: asBool(row.auto_confirm),
    isDemo: asBool(row.is_demo),
  };
}

function mapService(row: {
  id: string;
  name: string;
  duration_minutes: unknown;
  price_label: string;
  active: unknown;
  sort_order: unknown;
}): Service {
  return {
    id: row.id,
    name: row.name,
    durationMinutes: asInt(row.duration_minutes),
    priceLabel: row.price_label,
    active: asBool(row.active),
    sortOrder: asInt(row.sort_order),
  };
}

function mapBooking(row: BookingRow): Booking {
  return {
    id: row.id,
    serviceName: row.service_name,
    guestName: row.guest_name,
    guestPhone: row.guest_phone,
    guestNote: row.guest_note,
    startsAt: asDate(row.starts_at),
    endsAt: asDate(row.ends_at),
    status: asStatus(row.status),
  };
}

const bookingSelect = `select b.id, s.name as service_name, b.guest_name, b.guest_phone, b.guest_note, b.starts_at, b.ends_at, b.status
  from bookings b join services s on s.id = b.service_id`;

export async function loadSession(token: string | null): Promise<Session | null> {
  if (!token) return null;
  const rows = await sql<{
    account_id: string;
    email: string;
    business_id: string;
    name: string;
    slug: string;
    auto_confirm: unknown;
  }>(
    `select a.id as account_id, a.email, b.id as business_id, b.name, b.slug, b.auto_confirm
     from sessions s
     join accounts a on a.id = s.account_id
     join businesses b on b.account_id = a.id
     where s.token_hash = $1 and s.expires_at > now() and b.is_demo = false`,
    [hashToken(token)],
  );
  const row = rows[0];
  if (!row) return null;
  return {
    accountId: row.account_id,
    email: row.email,
    businessId: row.business_id,
    businessName: row.name,
    slug: row.slug,
    autoConfirm: asBool(row.auto_confirm),
  };
}

export async function createSession(accountId: string, token: string): Promise<void> {
  await sql(`delete from sessions where expires_at < now()`);
  await sql(
    `insert into sessions (token_hash, account_id, expires_at) values ($1, $2, now() + interval '14 days')`,
    [hashToken(token), accountId],
  );
}

export async function deleteSession(token: string): Promise<void> {
  await sql(`delete from sessions where token_hash = $1`, [hashToken(token)]);
}

export async function accountByEmail(email: string): Promise<{ id: string; passwordHash: string } | null> {
  const rows = await sql<{ id: string; password_hash: string }>(
    `select id, password_hash from accounts where email = $1`,
    [email],
  );
  const row = rows[0];
  if (!row) return null;
  return { id: row.id, passwordHash: row.password_hash };
}

export async function freeSlug(base: string): Promise<string> {
  let root = base;
  if (root.length < 3 || RESERVED_SLUGS.has(root)) root = `${root || "isletme"}-sayfa`;
  root = root.slice(0, 32).replace(/-+$/g, "");
  if (root.length < 3) root = "isletme";
  for (let index = 0; index < 20; index += 1) {
    const candidate = (index === 0 ? root : `${root}-${index + 1}`).slice(0, 40).replace(/-+$/g, "");
    if (!SLUG_RE.test(candidate) || RESERVED_SLUGS.has(candidate)) continue;
    const rows = await sql<{ id: string }>(`select id from businesses where slug = $1`, [candidate]);
    if (rows.length === 0) return candidate;
  }
  return `${root.slice(0, 28)}-${randomBytes(2).toString("hex")}`;
}

export async function businessBySlug(slug: string): Promise<Business | null> {
  const rows = await sql<Parameters<typeof mapBusiness>[0]>(
    `select id, account_id, name, slug, tagline, about, phone, address, slot_minutes, auto_confirm, is_demo
     from businesses where slug = $1`,
    [slug],
  );
  const row = rows[0];
  return row ? mapBusiness(row) : null;
}

export async function businessById(id: string): Promise<Business | null> {
  const rows = await sql<Parameters<typeof mapBusiness>[0]>(
    `select id, account_id, name, slug, tagline, about, phone, address, slot_minutes, auto_confirm, is_demo
     from businesses where id = $1`,
    [id],
  );
  const row = rows[0];
  return row ? mapBusiness(row) : null;
}

export async function servicesFor(businessId: string, activeOnly: boolean): Promise<Service[]> {
  const rows = await sql<Parameters<typeof mapService>[0]>(
    activeOnly
      ? `select id, name, duration_minutes, price_label, active, sort_order
         from services where business_id = $1 and active = true order by sort_order, name`
      : `select id, name, duration_minutes, price_label, active, sort_order
         from services where business_id = $1 order by sort_order, name`,
    [businessId],
  );
  return rows.map(mapService);
}

export async function serviceFor(id: string, businessId: string): Promise<Service | null> {
  const rows = await sql<Parameters<typeof mapService>[0]>(
    `select id, name, duration_minutes, price_label, active, sort_order
     from services where id = $1 and business_id = $2`,
    [id, businessId],
  );
  const row = rows[0];
  return row ? mapService(row) : null;
}

export async function hoursFor(businessId: string): Promise<HoursRow[]> {
  const rows = await sql<{ weekday: unknown; start_minute: unknown; end_minute: unknown }>(
    `select weekday, start_minute, end_minute from weekly_hours where business_id = $1`,
    [businessId],
  );
  return rows.map((row) => ({
    weekday: asInt(row.weekday),
    start: asInt(row.start_minute),
    end: asInt(row.end_minute),
  }));
}

export async function dayOffs(businessId: string, from: string, to: string): Promise<string[]> {
  const rows = await sql<{ day: string }>(
    `select day from day_offs where business_id = $1 and day >= $2 and day <= $3 order by day`,
    [businessId, from, to],
  );
  return rows.map((row) => asText(row.day).slice(0, 10));
}

export async function listBookings(
  businessId: string,
  mode: "gelecek" | "gecmis" | "iptal" | "pencere",
): Promise<Booking[]> {
  const start = atMinute(todayYmd(), 0).toISOString();
  const end = atMinute(addDays(todayYmd(), 14), 0).toISOString();
  let rows: BookingRow[];
  if (mode === "iptal") {
    rows = await sql<BookingRow>(
      `${bookingSelect} where b.business_id = $1 and b.status = 'cancelled' order by b.starts_at desc limit 100`,
      [businessId],
    );
  } else if (mode === "gecmis") {
    rows = await sql<BookingRow>(
      `${bookingSelect} where b.business_id = $1 and b.starts_at < $2 and b.status <> 'cancelled' order by b.starts_at desc limit 100`,
      [businessId, start],
    );
  } else if (mode === "pencere") {
    rows = await sql<BookingRow>(
      `${bookingSelect} where b.business_id = $1 and b.starts_at >= $2 and b.starts_at < $3 and b.status <> 'cancelled' order by b.starts_at asc limit 200`,
      [businessId, start, end],
    );
  } else {
    rows = await sql<BookingRow>(
      `${bookingSelect} where b.business_id = $1 and b.starts_at >= $2 and b.status <> 'cancelled' order by b.starts_at asc limit 200`,
      [businessId, start],
    );
  }
  return rows.map(mapBooking);
}

export async function bookingByToken(hash: string): Promise<ManagedBooking | null> {
  const rows = await sql<BookingRow>(
    `select b.id, s.name as service_name, b.guest_name, b.guest_phone, b.guest_note, b.starts_at, b.ends_at, b.status,
            biz.name as business_name, biz.slug, biz.is_demo
     from bookings b
     join services s on s.id = b.service_id
     join businesses biz on biz.id = b.business_id
     where b.manage_token_hash = $1`,
    [hash],
  );
  const row = rows[0];
  if (!row) return null;
  return {
    ...mapBooking(row),
    businessName: asText(row.business_name),
    slug: asText(row.slug),
    isDemo: asBool(row.is_demo),
  };
}
