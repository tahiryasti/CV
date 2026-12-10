import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { loadSession } from "./data";
import { SESSION_COOKIE } from "./session";
import type { Session } from "./types";

export async function currentSession(): Promise<Session> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value ?? null;
  const session = await loadSession(token);
  if (!session) redirect("/giris");
  return session;
}
