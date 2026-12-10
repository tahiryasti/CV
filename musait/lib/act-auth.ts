import "server-only";
import { randomUUID } from "node:crypto";
import { withTransaction } from "./db";
import { accountByEmail, createSession, deleteSession, freeSlug } from "./data";
import { uniqueField } from "./pg-error";
import { DUMMY_HASH, hashPassword, verifyPassword } from "./password";
import { limitVisitor } from "./rate";
import { guard, seeOther } from "./request";
import { clearSessionCookie, newToken, readToken, sessionCookie } from "./session";
import { slugify } from "./slug";
import { cleanLine, normalizeEmail } from "./text";

export async function signup(request: Request, form: URLSearchParams): Promise<Response> {
  return guard(request, "/kayit", async () => {
    const name = cleanLine(form.get("ad") ?? "", 80);
    const email = normalizeEmail(form.get("eposta") ?? "");
    const password = form.get("sifre") ?? "";
    const again = form.get("sifre2") ?? "";
    if (name.length < 2) return seeOther(request, "/kayit?hata=ad");
    if (!email) return seeOther(request, "/kayit?hata=eposta");
    if (password.length < 8 || password.length > 200) return seeOther(request, "/kayit?hata=sifre");
    if (password !== again) return seeOther(request, "/kayit?hata=sifre-uyusmadi");
    const gate = await limitVisitor(request, "signup", 5, 3600);
    const cookies = gate.cookie ? [gate.cookie] : [];
    if (!gate.ok) return seeOther(request, "/kayit?hata=limit", cookies);
    const passwordHash = await hashPassword(password);
    const accountId = randomUUID();
    const businessId = randomUUID();
    const serviceId = randomUUID();
    const slug = await freeSlug(slugify(name));
    try {
      await withTransaction(async (query) => {
        await query(`insert into accounts (id, email, password_hash) values ($1, $2, $3)`, [
          accountId,
          email,
          passwordHash,
        ]);
        await query(`insert into businesses (id, account_id, name, slug) values ($1, $2, $3, $4)`, [
          businessId,
          accountId,
          name,
          slug,
        ]);
        await query(
          `insert into services (id, business_id, name, duration_minutes, price_label, sort_order) values ($1, $2, 'Görüşme', 30, '', 0)`,
          [serviceId, businessId],
        );
        for (const weekday of [1, 2, 3, 4, 5]) {
          await query(
            `insert into weekly_hours (business_id, weekday, start_minute, end_minute) values ($1, $2, 540, 1080)`,
            [businessId, weekday],
          );
        }
      });
    } catch (error) {
      const field = uniqueField(error);
      if (field === "email") return seeOther(request, "/kayit?hata=eposta", cookies);
      if (field === "slug") return seeOther(request, "/kayit?hata=slug", cookies);
      throw error;
    }
    const token = newToken();
    await createSession(accountId, token);
    return seeOther(request, "/panel?durum=hosgeldin", [sessionCookie(token), ...cookies]);
  });
}

export async function login(request: Request, form: URLSearchParams): Promise<Response> {
  return guard(request, "/giris", async () => {
    const typed = (form.get("eposta") ?? "").trim().slice(0, 200);
    const email = normalizeEmail(typed);
    const password = (form.get("sifre") ?? "").slice(0, 200);
    const gate = await limitVisitor(request, "login", 10, 900);
    const cookies = gate.cookie ? [gate.cookie] : [];
    if (!gate.ok) return seeOther(request, "/giris?hata=limit", cookies);
    const user = email ? await accountByEmail(email) : null;
    const ok = await verifyPassword(password, user?.passwordHash ?? DUMMY_HASH);
    if (!user || !ok || user.passwordHash === "locked") return seeOther(request, "/giris?hata=giris", cookies);
    const token = newToken();
    await createSession(user.id, token);
    return seeOther(request, "/panel", [sessionCookie(token), ...cookies]);
  });
}

export async function logout(request: Request): Promise<Response> {
  return guard(request, "/giris", async () => {
    const token = readToken(request.headers.get("cookie"));
    if (token) await deleteSession(token);
    return seeOther(request, "/giris?durum=cikildi", [clearSessionCookie()]);
  });
}
