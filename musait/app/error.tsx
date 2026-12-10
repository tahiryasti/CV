"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main id="icerik" className="sheet wrap">
      <h1>Sayfa açılamadı</h1>
      <p>Bir aksaklık oldu. Yeniden dene.</p>
      <button className="btn btn-ink" type="button" onClick={() => reset()}>
        Yeniden dene
      </button>
    </main>
  );
}
