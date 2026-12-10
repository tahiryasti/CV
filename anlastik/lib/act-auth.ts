import "server-only";
import { randomUUID } from "node:crypto";
import { withTransaction } from "./db";
import { accountByEmail, createSession, deleteSession } from "./data";
import { DUMMY_HASH, hashPassword, verifyPassword } from "./password";
import { limitVisitor } from "./rate";
import { guard, seeOther } from "./request";
import { clearSessionCookie, newToken, readToken, sessionCookie } from "./session";
import { cleanLine, normalizeEmail } from "./text";

function emailTaken(error: unknown): boolean {
  if (typeof error !== "object" || error === null || !("code" in error)) return false;
  if ((error as { code?: string }).code !== "23505") return false;
  const detail = "detail" in error ? String((error as { detail?: unknown }).detail ?? "") : "";
  return detail.includes("(email)");
}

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
    try {
      await withTransaction(async (query) => {
        await query(`insert into accounts (id, email, password_hash, name) values ($1, $2, $3, $4)`, [
          accountId,
          email,
          passwordHash,
          name,
        ]);
      });
    } catch (error) {
      if (emailTaken(error)) return seeOther(request, "/kayit?hata=eposta", cookies);
      throw error;
    }
    const token = newToken();
    await createSession(accountId, token);
    return seeOther(request, "/panel/yeni?durum=hosgeldin", [sessionCookie(token), ...cookies]);
  });
}

export async function login(request: Request, form: URLSearchParams): Promise<Response> {
  return guard(request, "/giris", async () => {
    const email = normalizeEmail(form.get("eposta") ?? "");
    const password = (form.get("sifre") ?? "").slice(0, 200);
    const gate = await limitVisitor(request, "login", 10, 900);
    const cookies = gate.cookie ? [gate.cookie] : [];
    if (!gate.ok) return seeOther(request, "/giris?hata=limit", cookies);
    const user = email ? await accountByEmail(email) : null;
    const ok = await verifyPassword(password, user?.passwordHash ?? DUMMY_HASH);
    if (!user || !ok) return seeOther(request, "/giris?hata=giris", cookies);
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
