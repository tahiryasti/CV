import type { Metadata } from "next";
import { soonestShare } from "../../lib/soon";
import { PublicLink } from "../ui/public-link";
import { PanelNav } from "../ui/panel-nav";
import { currentSession } from "../../lib/viewer";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const metadata: Metadata = { title: "Panel", robots: { index: false, follow: false } };

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const session = await currentSession();
  const copyText = await soonestShare(session.slug);
  return (
    <div className="panel">
      <aside>
        <a className="brand" href="/">
          <span className="mark" aria-hidden="true">
            Mü
          </span>
          müsait
        </a>
        <p className="who">{session.businessName}</p>
        <p className="aside-mail">{session.email}</p>
        <PublicLink path={`/b/${session.slug}`} copyText={copyText ?? undefined} />
        <PanelNav />
        <form action="/api/form" method="post">
          <input type="hidden" name="action" value="cikis" />
          <button className="btn btn-quiet" type="submit">
            Çıkış
          </button>
        </form>
      </aside>
      <div className="panel-main">{children}</div>
    </div>
  );
}
