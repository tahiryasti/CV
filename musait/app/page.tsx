import { SiteFooter, SiteHeader } from "./ui/site";

export default function HomePage() {
  return (
    <div className="wrap">
      <SiteHeader />
      <main id="icerik">
        <section className="hero">
          <div>
            <p className="eyebrow">Randevu sayfası</p>
            <h1>Müşterin linke basar, saati seçer.</h1>
            <p className="lead">
              Haftalık saatini bir kez yaz. Hizmetini ekle. Linki gönder. Randevular panele düşer.
            </p>
            <div className="actions">
              <a className="btn btn-ink" href="/kayit">
                Hesabını aç
              </a>
              <a className="btn btn-line" href="/b/ornek-atolye">
                Örnek sayfayı aç
              </a>
            </div>
          </div>
          <figure className="sheet-preview">
            <figcaption>
              <span>Örnek görünüm</span>
              <span>Perşembe</span>
            </figcaption>
            <ul className="ledger">
              <li>
                <strong className="clock">09:30</strong>
                <span className="who">Ayşe K.</span>
                <span className="status confirmed">Kesin</span>
              </li>
              <li>
                <strong className="clock">11:00</strong>
                <span className="who">Boş</span>
                <span className="status open">Müsait</span>
              </li>
              <li>
                <strong className="clock">13:00</strong>
                <span className="who">Mert A.</span>
                <span className="status pending">Bekliyor</span>
              </li>
              <li>
                <strong className="clock">16:30</strong>
                <span className="who">Deniz Y.</span>
                <span className="status confirmed">Kesin</span>
              </li>
            </ul>
          </figure>
        </section>

        <section className="section">
          <h2>Nasıl işler</h2>
          <ol className="steps">
            <li>
              <p className="step-no">01</p>
              <p>İşinin adıyla hesap aç. Sayfan ve hafta içi 09:00–18:00 saatlerin hazır gelir.</p>
            </li>
            <li>
              <p className="step-no">02</p>
              <p>Hizmetin süresini, ücret yazısını ve çalıştığın günleri düzelt.</p>
            </li>
            <li>
              <p className="step-no">03</p>
              <p>Linki ilet. İsteyen kişi boş saati seçer. Kayıt bu panelde durur.</p>
            </li>
          </ol>
        </section>

        <section className="section split">
          <div>
            <h2>Hazır olan</h2>
            <ul className="plain">
              <li>Herkese açık randevu sayfası</li>
              <li>Hizmet, süre ve haftalık saat</li>
              <li>Kapalı gün</li>
              <li>Onay, iptal ve “geldi”</li>
              <li>Müşterinin kendi iptal bağlantısı</li>
            </ul>
          </div>
          <div>
            <h2>Henüz yok</h2>
            <ul className="plain">
              <li>Kartla tahsilat. Ücreti hizmetin yanında yazarsın, parayı randevuda alırsın.</li>
              <li>E-posta ve SMS. Müşteri onay ekranını görür, sen paneli görürsün.</li>
              <li>İkinci şube. Bir hesap, bir sayfa.</li>
            </ul>
          </div>
        </section>

        <section className="cta-band">
          <h2>Bugün aç</h2>
          <p>Ücretsiz başlar. Kart istenmez. Saatler Türkiye saatine göredir.</p>
          <a className="btn btn-ink" href="/kayit">
            Sayfamı aç
          </a>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
