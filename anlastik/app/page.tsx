import { formatLira } from "../lib/money";

const sample = [
  { label: "Salon boyası, iki kat", amount: 1850000 },
  { label: "Tavan ve kapı pervazı", amount: 450000 },
];

export default function HomePage() {
  const total = sample.reduce((sum, line) => sum + line.amount, 0);
  return (
    <div className="wrap">
      <header className="top">
        <a className="brand" href="/">
          Anlaştık
        </a>
        <nav className="nav">
          <a href="/giris">Giriş</a>
          <a className="btn" href="/kayit">
            Hesap aç
          </a>
        </nav>
      </header>
      <main id="icerik" className="hero">
        <div>
          <h1>Fiyat yazılsın. Sonra “öyle dememiştik” olmasın.</h1>
          <p className="lead">
            Usta fiyatı WhatsApp’ta yazar. Müşteri günler sonra başka bir rakam hatırlar. Anlaştık’ta fiyat bir
            sayfada durur. Müşteri kabul eder. İkiniz de aynı yazıyı görürsünüz.
          </p>
          <div className="actions">
            <a className="btn" href="/kayit">
              Teklif yaz
            </a>
            <a className="btn btn-line" href="/giris">
              Giriş yap
            </a>
          </div>
          <p className="fine">Para burada çekilmez. Bu bir avukat sözleşmesi de değil. Fiyatın yazılı halidir.</p>
        </div>
        <article className="sheet">
          <header>
            <div>
              <p className="who">Kaya Boya</p>
              <h2>Salon ve tavan</h2>
              <p className="who">Ayşe Hanım için</p>
            </div>
            <p className="stamp">Kabul</p>
          </header>
          <table className="lines">
            <thead>
              <tr>
                <th>İş</th>
                <th>Tutar</th>
              </tr>
            </thead>
            <tbody>
              {sample.map((line) => (
                <tr key={line.label}>
                  <td>{line.label}</td>
                  <td>{formatLira(line.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="sum">
            <span>Toplam</span>
            <b>{formatLira(total)}</b>
          </p>
          <p className="fine">Örnek görünüm. Gerçek bir anlaşma değil.</p>
        </article>
      </main>
    </div>
  );
}
