import { book, cancelGuest, setStatus } from "../../../lib/act-book";
import { login, logout, signup } from "../../../lib/act-auth";
import { addDayOff, closeService, removeDayOff, saveHours, saveProfile, saveService } from "../../../lib/act-studio";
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
    case "profil":
      return saveProfile(request, form);
    case "hizmet":
      return saveService(request, form);
    case "hizmet-kapat":
      return closeService(request, form);
    case "saatler":
      return saveHours(request, form);
    case "izin":
      return addDayOff(request, form);
    case "izin-sil":
      return removeDayOff(request, form);
    case "randevu":
      return book(request, form);
    case "randevu-durum":
      return setStatus(request, form);
    case "randevu-iptal":
      return cancelGuest(request, form);
    default:
      return new Response("Bilinmeyen istek.", {
        status: 400,
        headers: { "cache-control": "no-store", "content-type": "text/plain; charset=utf-8" },
      });
  }
}
