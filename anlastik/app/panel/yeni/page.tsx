import { one } from "../../../lib/text";
import { Field } from "../../ui/field";
import { Flash } from "../../ui/flash";

export const dynamic = "force-dynamic";
export const metadata = { title: "Yeni teklif" };

export default async function NewQuotePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  return (
    <main id="icerik">
      <h1>Yeni teklif</h1>
      <p>Boş satırlar kayda geçmez. En az bir iş ve tutar yaz.</p>
      <Flash hata={one(sp.hata)} durum={one(sp.durum)} />
      <form className="form" action="/api/form" method="post">
        <input type="hidden" name="action" value="teklif" />
        <Field label="İşin adı">
          <input name="baslik" required minLength={2} maxLength={80} placeholder="Salon boyası" />
        </Field>
        <Field label="Müşteri">
          <input name="musteri" required minLength={2} maxLength={80} placeholder="Ayşe Hanım" />
        </Field>
        <Field label="Kalemler" hint="Tutar örneği: 1500 veya 1.500,50">
          <div className="line-row">
            <input name="kalem" maxLength={120} placeholder="Ne yapılacak" />
            <input name="tutar" inputMode="decimal" placeholder="Tutar" />
          </div>
          <div className="line-row">
            <input name="kalem" maxLength={120} placeholder="İkinci kalem, gerekirse" />
            <input name="tutar" inputMode="decimal" />
          </div>
          <div className="line-row">
            <input name="kalem" maxLength={120} placeholder="Üçüncü kalem, gerekirse" />
            <input name="tutar" inputMode="decimal" />
          </div>
        </Field>
        <Field label="Not" hint="İstersen boş bırak. Neyin dahil olmadığını yaz.">
          <textarea name="not" maxLength={600} rows={4} />
        </Field>
        <Field label="Geçerlilik">
          <select name="sure" defaultValue="14">
            <option value="7">7 gün</option>
            <option value="14">14 gün</option>
            <option value="30">30 gün</option>
            <option value="">Süresiz</option>
          </select>
        </Field>
        <button className="btn" type="submit">
          Teklifi hazırla
        </button>
      </form>
    </main>
  );
}
