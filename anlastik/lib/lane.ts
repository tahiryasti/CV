import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export const LANE_COUNT = 256;

// Address lanes, cookie lanes, and one anonymous lane, for each limited action.
export const MAX_COUNTERS = 3 * (1 + LANE_COUNT * 2);

const SLOT_RE = /^(anon|[ac]:(\d{1,3}))$/;

export function clientAddress(input: {
  vercelForwarded: string | null;
  realIp: string | null;
  forwardedFor: string | null;
}): string | null {
  // The platform-set address selects the lane. x-real-ip is used only when that header is absent.
  return oneAddress(input.vercelForwarded) ?? oneAddress(input.forwardedFor) ?? oneAddress(input.realIp);
}

export function classifyVisitor(
  address: string | null,
  token: string | null,
  secret: string | null,
): { slot: string; issue: boolean } {
  // Identified visitors never share the anonymous lane, so one caller cannot lock the others out.
  if (address) return { slot: `a:${laneOf(`ip:${address}`)}`, issue: false };
  if (secret && token) {
    const lane = visitorLane(token, secret);
    if (lane !== null) return { slot: `c:${lane}`, issue: false };
  }
  return { slot: "anon", issue: true };
}

export function counterBucket(purpose: "login" | "signup" | "act", slot: string): string | null {
  if (!knownSlot(slot)) return null;
  return `${purpose}:${slot}`;
}

export function knownCounter(bucket: string): boolean {
  const split = bucket.indexOf(":");
  if (split <= 0) return false;
  const purpose = bucket.slice(0, split);
  if (purpose !== "login" && purpose !== "signup" && purpose !== "act") return false;
  return knownSlot(bucket.slice(split + 1));
}

export function signVisitor(id: string, secret: string): string {
  return `${id}.${mac(id, secret)}`;
}

export function visitorLane(token: string, secret: string): number | null {
  const split = token.indexOf(".");
  if (split <= 0) return null;
  const id = token.slice(0, split);
  const given = token.slice(split + 1);
  if (!/^[A-Za-z0-9_-]{22}$/.test(id) || !/^[A-Za-z0-9_-]{22}$/.test(given)) return null;
  const expected = mac(id, secret);
  const left = Buffer.from(given);
  const right = Buffer.from(expected);
  if (left.length !== right.length || !timingSafeEqual(left, right)) return null;
  return laneOf(`visitor:${id}`);
}

export function visitorCookie(token: string, secure: boolean): string {
  const flag = secure ? "; Secure" : "";
  return `anlastik_v=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=1800${flag}`;
}

export function cookieValue(header: string | null, name: string): string | null {
  if (!header) return null;
  for (const part of header.split(";")) {
    const [raw, ...rest] = part.trim().split("=");
    if (raw === name) return rest.join("=") || null;
  }
  return null;
}

function knownSlot(slot: string): boolean {
  const match = SLOT_RE.exec(slot);
  if (!match) return false;
  if (slot === "anon") return true;
  return Number(match[2]) < LANE_COUNT;
}

function laneOf(label: string): number {
  return createHash("sha256").update(label).digest().readUInt16BE(0) % LANE_COUNT;
}

function mac(id: string, secret: string): string {
  return createHmac("sha256", secret).update(id).digest("base64url").slice(0, 22);
}

function oneAddress(value: string | null): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (trimmed.length === 0 || trimmed.length > 64 || /[,\s/]/.test(trimmed)) return null;
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(trimmed)) {
    return trimmed.split(".").every((part) => Number(part) <= 255) ? trimmed : null;
  }
  if (!/^[0-9a-f:]{2,39}$/i.test(trimmed) || !trimmed.includes(":") || trimmed.includes(":::")) return null;
  if (trimmed.split("::").length > 2) return null;
  return trimmed.toLowerCase();
}
