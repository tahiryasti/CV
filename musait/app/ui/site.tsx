export function SiteHeader() {
  return (
    <header className="topbar">
      <a className="brand" href="/">
        <span className="mark" aria-hidden="true">
          Mü
        </span>
        müsait
      </a>
      <nav className="top-nav" aria-label="Hesap">
        <a className="text-link" href="/giris">
          Giriş
        </a>
        <a className="btn btn-ink" href="/kayit">
          Hesap aç
        </a>
      </nav>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="foot">
      <p>Müsait bir randevu sayfasıdır. Kartla ödeme ve SMS hatırlatması yok.</p>
    </footer>
  );
}
