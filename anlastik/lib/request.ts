import "server-only";
import { crossSiteDecision } from "./http";
import { loadSession } from "./data";
import { readToken } from "./session";
import type { Session } from "./types";

export function seeOther(_request: Request, path: string, cookies: string[] = []): Response {
  // Relative Location keeps the browser on the public host. An absolute URL
  // built from the incoming request points at the host in front of the app.
  const headers = new Headers({
    location: safePath(path),
    "cache-control": "no-store",
  });
  for (const cookie of cookies) headers.append("set-cookie", cookie);
  return new Response(null, { status: 303, headers });
}

function safePath(path: string): string {
  if (!path.startsWith("/") || path.startsWith("//") || /[\s\\]/.test(path) || path.includes("://")) return "/";
  return path;
}

export async function guard(request: Request, path: string, fn: () => Promise<Response>): Promise<Response> {
  try {
    return await fn();
  } catch (error) {
    console.error("form action failed");
    if (process.env.NODE_ENV !== "production") console.error(error);
    const join = path.includes("?") ? "&" : "?";
    return seeOther(request, `${path}${join}hata=sunucu`);
  }
}

export async function readForm(request: Request): Promise<URLSearchParams | Response> {
  const decision = crossSiteDecision(request.headers.get("sec-fetch-site"), request.headers.get("origin"));
  if (decision === "deny") {
    return new Response("Bu istek kabul edilmedi.", {
      status: 403,
      headers: { "cache-control": "no-store", "content-type": "text/plain; charset=utf-8" },
    });
  }
  const body = await readLimited(request, 24_000);
  if (body instanceof Response) return body;
  return new URLSearchParams(new TextDecoder().decode(body));
}

export async function owner(request: Request): Promise<Session | Response> {
  const session = await loadSession(readToken(request.headers.get("cookie")));
  if (!session) return seeOther(request, "/giris?hata=yetki");
  return session;
}

async function readLimited(request: Request, max: number): Promise<Uint8Array | Response> {
  const reader = request.body?.getReader();
  if (!reader) return new Uint8Array();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (!value) continue;
    total += value.byteLength;
    if (total > max) {
      await reader.cancel();
      return new Response("İstek çok büyük.", {
        status: 413,
        headers: { "cache-control": "no-store", "content-type": "text/plain; charset=utf-8" },
      });
    }
    chunks.push(value);
  }
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return out;
}
