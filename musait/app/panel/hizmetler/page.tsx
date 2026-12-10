import { servicesFor } from "../../../lib/data";
import { one } from "../../../lib/text";
import { currentSession } from "../../../lib/viewer";
import { Field } from "../../ui/field";
import { Flash } from "../../ui/flash";

export const dynamic = "force-dynamic";

export default async function ServicesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await currentSession();
  const sp = await searchParams;
  const services = await servicesFor(session.businessId, true);
  return (
    <main id="icerik">
      <h1>Hizmetler</h1>
      <p className="muted">Ücret yazısı sayfada görünür. Tahsilat bu uygulamada yapılmaz.</p>
      <Flash hata={one(sp.hata)} durum={one(sp.durum)} />
      {services.map((service) => (
        <div className="service" key={service.id}>
          <form className="form" action="/api/form" method="post">
            <input type="hidden" name="action" value="hizmet" />
            <input type="hidden" name="id" value={service.id} />
            <Field label="Ad">
              <input name="ad" defaultValue={service.name} required minLength={2} maxLength={60} />
            </Field>
            <Field label="Süre (dakika)">
              <input name="sure" inputMode="numeric" defaultValue={service.durationMinutes} required />
            </Field>
            <Field label="Ücret yazısı" hint="Boş bırakabilirsin. Örnek: 1.500 TL">
              <input name="ucret" defaultValue={service.priceLabel} maxLength={40} />
            </Field>
            <div className="service-actions">
              <button className="btn btn-ink" type="submit">
                Kaydet
              </button>
            </div>
          </form>
          <form action="/api/form" method="post">
            <input type="hidden" name="action" value="hizmet-kapat" />
            <input type="hidden" name="id" value={service.id} />
            <button className="btn btn-line" type="submit">
              Kaldır
            </button>
          </form>
        </div>
      ))}
      <h2>Yeni hizmet</h2>
      <form className="form" action="/api/form" method="post">
        <input type="hidden" name="action" value="hizmet" />
        <Field label="Ad">
          <input name="ad" required minLength={2} maxLength={60} />
        </Field>
        <Field label="Süre (dakika)">
          <input name="sure" inputMode="numeric" defaultValue="30" required />
        </Field>
        <Field label="Ücret yazısı">
          <input name="ucret" maxLength={40} />
        </Field>
        <button className="btn btn-ink" type="submit">
          Ekle
        </button>
      </form>
    </main>
  );
}
