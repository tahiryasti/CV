import { businessById } from "../../../lib/data";
import { one } from "../../../lib/text";
import { currentSession } from "../../../lib/viewer";
import { Field } from "../../ui/field";
import { Flash } from "../../ui/flash";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function PageSettings({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await currentSession();
  const business = await businessById(session.businessId);
  if (!business) notFound();
  const sp = await searchParams;
  return (
    <main id="icerik">
      <h1>Sayfa</h1>
      <p className="muted">Sayfa adını değiştirirsen eski link çalışmaz.</p>
      <Flash hata={one(sp.hata)} durum={one(sp.durum)} />
      <form className="form" action="/api/form" method="post">
        <input type="hidden" name="action" value="profil" />
        <Field label="İşinin adı">
          <input name="ad" defaultValue={business.name} required minLength={2} maxLength={80} />
        </Field>
        <Field label="Sayfa adı" hint="Linkin sonundaki kelime. Küçük harf ve tire.">
          <input name="slug" defaultValue={business.slug} required minLength={3} maxLength={40} />
        </Field>
        <Field label="Kısa cümle">
          <input name="slogan" defaultValue={business.tagline} maxLength={120} />
        </Field>
        <Field label="Hakkında">
          <textarea name="hakkinda" defaultValue={business.about} maxLength={800} />
        </Field>
        <Field label="Telefon" hint="Boş bırakabilirsin.">
          <input name="telefon" defaultValue={business.phone} autoComplete="tel" maxLength={20} />
        </Field>
        <Field label="Adres">
          <input name="adres" defaultValue={business.address} maxLength={160} />
        </Field>
        <Field label="Saat aralığı" hint="Açık saatlerin içinde slotlar bu adımla dizilir.">
          <select name="aralik" defaultValue={String(business.slotMinutes)}>
            {[15, 20, 30, 45, 60].map((minutes) => (
              <option key={minutes} value={minutes}>
                {minutes} dakika
              </option>
            ))}
          </select>
        </Field>
        <label className="check">
          <input type="checkbox" name="otomatik" value="1" defaultChecked={business.autoConfirm} />
          Seçilen saat hemen kesinleşsin
        </label>
        <button className="btn btn-ink" type="submit">
          Kaydet
        </button>
      </form>
    </main>
  );
}
