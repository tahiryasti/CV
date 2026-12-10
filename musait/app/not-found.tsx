import { SiteFooter, SiteHeader } from "./ui/site";

export default function NotFound() {
  return (
    <div className="wrap">
      <SiteHeader />
      <main id="icerik" className="sheet">
        <p className="eyebrow">404</p>
        <h1>Bu sayfa yok</h1>
        <p>Adres değişmiş ya da hiç açılmamış olabilir.</p>
        <a className="btn btn-ink" href="/">
          Ana sayfa
        </a>
      </main>
      <SiteFooter />
    </div>
  );
}
