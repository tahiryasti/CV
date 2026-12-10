import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { quoteByPublicId, totalKurus } from "../../../lib/data";
import { formatDay, formatLira, todayYmd } from "../../../lib/money";
import { PUBLIC_ID_RE } from "../../../lib/session";
import { one } from "../../../lib/text";
import type { Quote } from "../../../lib/types";
import { Field } from "../../ui/field";
import { Flash } from "../../ui/flash";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  if (!PUBLIC_ID_RE.test(id)) return { title: "Teklif yok", robots: { index: false, follow: false } };
  const quote = await quoteByPublicId(id);
  if (!quote) return { title: "Teklif yok", robots: { index: false, follow: false } };
  return { title: quote.title, robots: { index: false, follow: false } };
}

function stamp(quote: Quote, expired: boolean): { className: string; label: string } | null {
  if (quote.status === "accepted") return { className: "stamp", label: "Kabul" };
  if (quote.status === "declined") return { className: "stamp no", label: "Ret" };
  if (expired) return { className: "stamp no", label: "Süresi doldu" };
  return null;
}

export default async function QuotePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { id } = await params;
  if (!PUBLIC_ID_RE.test(id)) notFound();
  const quote = await quoteByPublicId(id);
  if (!quote) notFound();
  const sp = await searchParams;
  const expired = quote.status === "sent" && quote.validUntil !== null && quote.validUntil < todayYmd();
  const mark = stamp(quote, expired);
  const open = quote.status === "sent" && !expired;
  return (
    <div className="sheet-page">
      <header className="top">
        <a className="brand" href="/">
          Anlaştık
        </a>
      </header>
      <main id="icerik">
        <article className="sheet">
          <header>
            <div>
              <p className="who">{quote.ownerName}</p>
              <h1>{quote.title}</h1>
              <p className="who">{quote.clientName} için</p>
            </div>
            {mark ? <p className={mark.className}>{mark.label}</p> : null}
          </header>
          <table className="lines">
            <thead>
              <tr>
                <th>İş</th>
                <th>Tutar</th>
              </tr>
            </thead>
            <tbody>
              {quote.lines.map((line, index) => (
                <tr key={index}>
                  <td>{line.label}</td>
                  <td>{formatLira(line.amountKurus)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="sum">
            <span>Toplam</span>
            <b>{formatLira(totalKurus(quote.lines))}</b>
          </p>
          {quote.note ? <p>{quote.note}</p> : null}
          {quote.validUntil ? <p className="fine">Bu yazı {formatDay(quote.validUntil)} tarihine kadar geçerlidir.</p> : null}
          {quote.status === "accepted" && quote.acceptedAt ? (
            <p>
              {quote.acceptedName} kabul etti.{" "}
              {new Intl.DateTimeFormat("tr-TR", {
                timeZone: "Europe/Istanbul",
                day: "numeric",
                month: "long",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              }).format(quote.acceptedAt)}
            </p>
          ) : null}
          <p className="fine">Para bu sayfada çekilmez. Bu bir avukat sözleşmesi değil. İkiniz de aynı fiyatı görürsünüz.</p>
        </article>
        <Flash hata={one(sp.hata)} />
        {open ? (
          <>
            <form className="form" action="/api/form" method="post">
              <input type="hidden" name="action" value="kabul" />
              <input type="hidden" name="id" value={quote.publicId} />
              <Field label="Adın">
                <input name="ad" required minLength={2} maxLength={80} autoComplete="name" />
              </Field>
              <button className="btn" type="submit">
                Kabul ediyorum
              </button>
            </form>
            <form action="/api/form" method="post">
              <input type="hidden" name="action" value="ret" />
              <input type="hidden" name="id" value={quote.publicId} />
              <button className="btn btn-line" type="submit">
                Bu teklifi kabul etmiyorum
              </button>
            </form>
          </>
        ) : null}
      </main>
    </div>
  );
}
