import "server-only";
import { randomBytes } from "node:crypto";
import { sql, withTransaction } from "./db";
import {
  classifyVisitor,
  clientAddress,
  cookieValue,
  counterBucket,
  signVisitor,
  visitorCookie,
} from "./lane";
import { takeSlot } from "./rate-core";

const memory = globalThis as unknown as { visitorMac?: string };

export async function limitVisitor(
  request: Request,
  purpose: "login" | "signup" | "act",
  limit: number,
  windowSeconds: number,
): Promise<{ ok: boolean; cookie: string | null }> {
  const address = clientAddress({
    vercelForwarded: request.headers.get("x-vercel-forwarded-for"),
    realIp: request.headers.get("x-real-ip"),
    forwardedFor: request.headers.get("x-forwarded-for"),
  });
  const secret = address ? null : await visitorMac();
  const token = address ? null : cookieValue(request.headers.get("cookie"), "anlastik_v");
  const decision = classifyVisitor(address, token, secret);
  const bucket = counterBucket(purpose, decision.slot);
  if (!bucket) return { ok: false, cookie: null };
  const ok = await withTransaction((query) => takeSlot(query, bucket, limit, windowSeconds));
  if (!ok || !decision.issue || !secret) return { ok, cookie: null };
  const signed = signVisitor(randomBytes(16).toString("base64url"), secret);
  return { ok: true, cookie: visitorCookie(signed, process.env.NODE_ENV === "production") };
}

async function visitorMac(): Promise<string> {
  if (memory.visitorMac) return memory.visitorMac;
  const existing = await sql<{ value: string }>(`select value from app_settings where key = 'visitor_mac'`);
  if (existing[0]?.value) {
    memory.visitorMac = existing[0].value;
    return memory.visitorMac;
  }
  const created = randomBytes(32).toString("hex");
  await sql(`insert into app_settings (key, value) values ('visitor_mac', $1) on conflict (key) do nothing`, [created]);
  const again = await sql<{ value: string }>(`select value from app_settings where key = 'visitor_mac'`);
  memory.visitorMac = again[0]?.value || created;
  return memory.visitorMac;
}
