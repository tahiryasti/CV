import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { loadSession } from "../../lib/data";
import { SESSION_COOKIE } from "../../lib/session";
import { one } from "../../lib/text";
import { Flash } from "../ui/flash";
import { Field } from "../ui/field";
import { SiteFooter, SiteHeader } from "../ui/site";

export const dynamic = "force-dynamic";
export const metadata = { title: "Giriş" };

export default async function LoginPage({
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
        <h1>Giriş</h1>
        <Flash hata={one(sp.hata)} durum={one(sp.durum)} />
        <form className="form" action="/api/form" method="post">
          <input type="hidden" name="action" value="giris" />
          <Field label="E-posta">
            <input name="eposta" type="email" autoComplete="email" required maxLength={200} />
          </Field>
          <Field label="Şifre">
            <input name="sifre" type="password" autoComplete="current-password" required maxLength={200} />
          </Field>
          <button className="btn btn-ink" type="submit">
            Giriş yap
          </button>
        </form>
        <p>
          Hesabın yoksa <a className="text-link" href="/kayit">kayıt ol</a>.
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}
