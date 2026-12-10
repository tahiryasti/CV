import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { loadSession } from "../../lib/data";
import { SESSION_COOKIE } from "../../lib/session";
import { one } from "../../lib/text";
import { Field } from "../ui/field";
import { Flash } from "../ui/flash";
import { SiteFooter, SiteHeader } from "../ui/site";

export const dynamic = "force-dynamic";
export const metadata = { title: "Hesap aç" };

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value ?? null;
  if (await loadSession(token)) redirect("/panel");
  const sp = await searchParams;
  return (
    <div className="wrap">
      <SiteHeader />
      <main id="icerik" className="sheet">
        <h1>Hesabını aç</h1>
        <p>Ücretsiz. Kart istenmez. Açılınca randevu linkin hazır olur.</p>
        <Flash hata={one(sp.hata)} durum={one(sp.durum)} />
        <form className="form" action="/api/form" method="post">
          <input type="hidden" name="action" value="kayit" />
          <Field label="İşinin adı" hint="Sayfada bu ad görünür.">
            <input name="ad" autoComplete="organization" required minLength={2} maxLength={80} />
          </Field>
          <Field label="E-posta">
            <input name="eposta" type="email" autoComplete="email" required maxLength={200} />
          </Field>
          <Field label="Şifre" hint="En az 8 karakter.">
            <input name="sifre" type="password" autoComplete="new-password" required minLength={8} maxLength={200} />
          </Field>
          <Field label="Şifre tekrar">
            <input name="sifre2" type="password" autoComplete="new-password" required minLength={8} maxLength={200} />
          </Field>
          <button className="btn btn-ink" type="submit">
            Sayfamı aç
          </button>
        </form>
        <p>
          Hesabın varsa <a className="text-link" href="/giris">giriş yap</a>.
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}
