import "server-only";
import { randomUUID } from "node:crypto";
import { countQuotes } from "./data";
import { withTransaction } from "./db";
import { parseLira, plusDays } from "./money";
import { limitVisitor } from "./rate";
import { guard, owner, seeOther } from "./request";
import { newPublicId, PUBLIC_ID_RE } from "./session";
import { cleanBlock, cleanLine } from "./text";

function readLines(form: URLSearchParams): { label: string; amountKurus: number }[] | "bad" {
  const labels = form.getAll("kalem");
  const amounts = form.getAll("tutar");
  const count = Math.max(labels.length, amounts.length);
  const lines: { label: string; amountKurus: number }[] = [];
  for (let index = 0; index < count && index < 8; index += 1) {
    const label = cleanLine(labels[index] ?? "", 120);
    const raw = (amounts[index] ?? "").trim();
    if (!label && !raw) continue;
    const amount = parseLira(raw);
    if (label.length < 2 || amount === null) return "bad";
    lines.push({ label, amountKurus: amount });
  }
  if (lines.length === 0 || lines.length > 8) return "bad";
  return lines;
}

export async function createQuote(request: Request, form: URLSearchParams): Promise<Response> {
  return guard(request, "/panel/yeni", async () => {
    const session = await owner(request);
    if (session instanceof Response) return session;
    const title = cleanLine(form.get("baslik") ?? "", 80);
    const client = cleanLine(form.get("musteri") ?? "", 80);
    const note = cleanBlock(form.get("not") ?? "", 600);
    const span = form.get("sure") ?? "";
    if (title.length < 2 || client.length < 2) return seeOther(request, "/panel/yeni?hata=eksik");
    if ((form.get("not") ?? "").trim().length > 600) return seeOther(request, "/panel/yeni?hata=eksik");
    const lines = readLines(form);
    if (lines === "bad") return seeOther(request, "/panel/yeni?hata=tutar");
    const days = span === "7" || span === "14" || span === "30" ? Number(span) : null;
    if (span !== "" && days === null) return seeOther(request, "/panel/yeni?hata=eksik");
    if ((await countQuotes(session.accountId)) >= 200) return seeOther(request, "/panel/yeni?hata=limit");
    const id = randomUUID();
    const publicId = newPublicId();
    const validUntil = days === null ? null : plusDays(days);
    await withTransaction(async (query) => {
      await query(
        `insert into quotes (id, account_id, public_id, title, client_name, note, valid_until)
         values ($1, $2, $3, $4, $5, $6, $7)`,
        [id, session.accountId, publicId, title, client, note, validUntil],
      );
      for (const [index, line] of lines.entries()) {
        await query(
          `insert into quote_lines (id, quote_id, label, amount_kurus, sort_order) values ($1, $2, $3, $4, $5)`,
          [randomUUID(), id, line.label, line.amountKurus, index],
        );
      }
    });
    return seeOther(request, "/panel?durum=hazir");
  });
}

export async function answerQuote(request: Request, form: URLSearchParams, status: "accepted" | "declined"): Promise<Response> {
  const publicId = form.get("id") ?? "";
  const back = PUBLIC_ID_RE.test(publicId) ? `/s/${publicId}` : "/";
  return guard(request, back, async () => {
    if (!PUBLIC_ID_RE.test(publicId)) return seeOther(request, "/");
    const gate = await limitVisitor(request, "act", 20, 3600);
    const cookies = gate.cookie ? [gate.cookie] : [];
    if (!gate.ok) return seeOther(request, `${back}?hata=limit`, cookies);
    const name = status === "accepted" ? cleanLine(form.get("ad") ?? "", 80) : "";
    if (status === "accepted" && name.length < 2) return seeOther(request, `${back}?hata=ad`, cookies);
    const rows = await withTransaction(async (query) => {
      return query<{ id: string }>(
        `update quotes
         set status = $1, accepted_name = $2, accepted_at = case when $1 = 'accepted' then now() else accepted_at end
         where public_id = $3 and status = 'sent'
           and (valid_until is null or valid_until >= (now() at time zone 'Europe/Istanbul')::date)
         returning id`,
        [status, name, publicId],
      );
    });
    if (rows.length === 0) return seeOther(request, `${back}?hata=kapali`, cookies);
    return seeOther(request, back, cookies);
  });
}
