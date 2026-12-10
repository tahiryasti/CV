import "server-only";
import { sql } from "./db";
import { hashToken } from "./session";
import { asDay, asInt } from "./text";
import type { Line, Quote, Session } from "./types";

function asStatus(value: string): Quote["status"] {
  if (value === "accepted" || value === "declined" || value === "sent") return value;
  return "sent";
}

function asDate(value: unknown): Date | null {
  if (!value) return null;
  if (value instanceof Date) return value;
  const date = new Date(String(value));
  return Number.isNaN(date.getTime()) ? null : date;
}

export async function loadSession(token: string | null): Promise<Session | null> {
  if (!token) return null;
  const rows = await sql<{ account_id: string; email: string; name: string }>(
    `select a.id as account_id, a.email, a.name
     from sessions s join accounts a on a.id = s.account_id
     where s.token_hash = $1 and s.expires_at > now()`,
    [hashToken(token)],
  );
  const row = rows[0];
  if (!row) return null;
  return { accountId: row.account_id, email: row.email, name: row.name };
}

export async function createSession(accountId: string, token: string): Promise<void> {
  await sql(`insert into sessions (token_hash, account_id, expires_at) values ($1, $2, now() + interval '14 days')`, [
    hashToken(token),
    accountId,
  ]);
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

export async function countQuotes(accountId: string): Promise<number> {
  const rows = await sql<{ n: number }>(`select count(*)::int as n from quotes where account_id = $1`, [accountId]);
  return asInt(rows[0]?.n);
}

type QuoteRow = {
  id: string;
  public_id: string;
  title: string;
  client_name: string;
  note: string;
  valid_until: unknown;
  status: string;
  accepted_name: string;
  accepted_at: unknown;
  created_at: unknown;
  owner_name: string;
};

function mapQuote(row: QuoteRow, lines: Line[]): Quote {
  return {
    id: row.id,
    publicId: row.public_id,
    title: row.title,
    clientName: row.client_name,
    note: row.note,
    validUntil: asDay(row.valid_until),
    status: asStatus(row.status),
    acceptedName: row.accepted_name,
    acceptedAt: asDate(row.accepted_at),
    createdAt: asDate(row.created_at) ?? new Date(),
    ownerName: row.owner_name,
    lines,
  };
}

async function linesFor(ids: string[]): Promise<Map<string, Line[]>> {
  const grouped = new Map<string, Line[]>();
  if (ids.length === 0) return grouped;
  const rows = await sql<{ quote_id: string; label: string; amount_kurus: unknown }>(
    `select quote_id, label, amount_kurus from quote_lines
     where quote_id = any($1::text[]) order by sort_order`,
    [ids],
  );
  for (const row of rows) {
    const list = grouped.get(row.quote_id) ?? [];
    list.push({ label: row.label, amountKurus: asInt(row.amount_kurus) });
    grouped.set(row.quote_id, list);
  }
  return grouped;
}

const quoteSelect = `select q.id, q.public_id, q.title, q.client_name, q.note, q.valid_until, q.status,
  q.accepted_name, q.accepted_at, q.created_at, a.name as owner_name
  from quotes q join accounts a on a.id = q.account_id`;

export async function listQuotes(accountId: string): Promise<Quote[]> {
  const rows = await sql<QuoteRow>(
    `${quoteSelect} where q.account_id = $1 order by q.created_at desc limit 50`,
    [accountId],
  );
  const lines = await linesFor(rows.map((row) => row.id));
  return rows.map((row) => mapQuote(row, lines.get(row.id) ?? []));
}

export async function quoteByPublicId(publicId: string): Promise<Quote | null> {
  const rows = await sql<QuoteRow>(`${quoteSelect} where q.public_id = $1`, [publicId]);
  const row = rows[0];
  if (!row) return null;
  const lines = await linesFor([row.id]);
  return mapQuote(row, lines.get(row.id) ?? []);
}

export function totalKurus(lines: Line[]): number {
  return lines.reduce((sum, line) => sum + line.amountKurus, 0);
}
