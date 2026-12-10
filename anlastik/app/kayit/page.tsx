import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { loadSession } from "../../lib/data";
import { SESSION_COOKIE } from "../../lib/session";
import { one } from "../../lib/text";
import { Field } from "../ui/field";
import { Flash } from "../ui/flash";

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
      <header className="top">
        <a className="brand" href="/">
          Anlaştık
        </a>
      </header>
      <main id="icerik">
        <h1>Hesabını aç</h1>
        <p>Adın teklifin üstünde görünür. Müşteri kime baktığını bilir.</p>
        <Flash hata={one(sp.hata)} />
        <form className="form" action="/api/form" method="post">
          <input type="hidden" name="action" value="kayit" />
          <Field label="Adın veya dükkânın">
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
          <button className="btn" type="submit">
            Hesabı aç
          </button>
        </form>
      </main>
    </div>
  );
}
