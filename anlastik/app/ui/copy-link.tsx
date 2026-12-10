"use client";

import { useEffect, useState } from "react";

export function CopyLink({ path }: { path: string }) {
  const [full, setFull] = useState(path);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    setFull(window.location.origin + path);
  }, [path]);
  return (
    <div className="copylink">
      <a href={path}>{full}</a>
      <button
        className="btn btn-line"
        type="button"
        onClick={() => {
          const text = `Teklifi buradan aç, fiyat yazılı: ${full}`;
          navigator.clipboard
            ?.writeText(text)
            .then(() => {
              setCopied(true);
              window.setTimeout(() => setCopied(false), 1600);
            })
            .catch(() => undefined);
        }}
      >
        {copied ? "Kopyalandı" : "Mesajı kopyala"}
      </button>
    </div>
  );
}
