import { login, logout, signup } from "../../../lib/act-auth";
import { answerQuote, createQuote } from "../../../lib/act-quote";
import { readForm } from "../../../lib/request";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET() {
  return new Response(null, { status: 405, headers: { allow: "POST", "cache-control": "no-store" } });
}

export async function POST(request: Request) {
  const form = await readForm(request);
  if (form instanceof Response) return form;
  switch (form.get("action") ?? "") {
    case "kayit":
      return signup(request, form);
    case "giris":
      return login(request, form);
    case "cikis":
      return logout(request);
    case "teklif":
      return createQuote(request, form);
    case "kabul":
      return answerQuote(request, form, "accepted");
    case "ret":
      return answerQuote(request, form, "declined");
    default:
      return new Response("Bilinmeyen istek.", {
        status: 400,
        headers: { "cache-control": "no-store", "content-type": "text/plain; charset=utf-8" },
      });
  }
}
