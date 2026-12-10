import type { Metadata } from "next";
import { currentSession } from "../../lib/viewer";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const metadata: Metadata = { title: "Teklifler", robots: { index: false, follow: false } };

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const session = await currentSession();
  return (
    <div className="wrap">
      <header className="top">
        <a className="brand" href="/panel">
          Anlaştık
        </a>
        <nav className="nav">
          <span className="fine">{session.name}</span>
          <a href="/panel/yeni">Yeni teklif</a>
          <form action="/api/form" method="post">
            <input type="hidden" name="action" value="cikis" />
            <button className="btn btn-quiet" type="submit">
              Çıkış
            </button>
          </form>
        </nav>
      </header>
      {children}
    </div>
  );
}
