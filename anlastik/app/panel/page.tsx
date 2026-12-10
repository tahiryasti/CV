import { listQuotes, totalKurus } from "../../lib/data";
import { formatLira } from "../../lib/money";
import { one } from "../../lib/text";
import { currentSession } from "../../lib/viewer";
import { CopyLink } from "../ui/copy-link";
import { Flash } from "../ui/flash";

export const dynamic = "force-dynamic";

function tag(status: string): { className: string; label: string } {
  if (status === "accepted") return { className: "tag accepted", label: "Kabul edildi" };
  if (status === "declined") return { className: "tag declined", label: "Reddedildi" };
  return { className: "tag", label: "Cevap bekliyor" };
}

export default async function PanelPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await currentSession();
  const sp = await searchParams;
  const quotes = await listQuotes(session.accountId);
  return (
    <main id="icerik">
      <div className="panel-bar">
        <h1>Tekliflerin</h1>
        <a className="btn" href="/panel/yeni">
          Yeni teklif
        </a>
      </div>
      <Flash hata={one(sp.hata)} durum={one(sp.durum)} />
      {quotes.length === 0 ? (
        <p>Henüz teklif yok. Bir iş, bir fiyat yaz. Linki müşteriye at.</p>
      ) : (
        <div className="quote-list">
          {quotes.map((quote) => {
            const state = tag(quote.status);
            return (
              <article className="quote-row" key={quote.id}>
                <div className="row-top">
                  <h2>{quote.title}</h2>
                  <span className={state.className}>{state.label}</span>
                </div>
                <p>
                  {quote.clientName} · {formatLira(totalKurus(quote.lines))}
                </p>
                <CopyLink path={`/s/${quote.publicId}`} />
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
