"use client";

import { useEffect, useState } from "react";

export function PublicLink({ path, copyText }: { path: string; copyText?: string }) {
  const [full, setFull] = useState(path);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    setFull(window.location.origin + path);
  }, [path]);
  const message = copyText ? `${copyText} ${full}` : full;
  return (
    <div className="linkbar">
      {copyText ? <p className="share-note">{copyText}</p> : null}
      <a href={path}>{full}</a>
      <button
        className="btn btn-line"
        type="button"
        onClick={() => {
          navigator.clipboard
            ?.writeText(message)
            .then(() => {
              setCopied(true);
              window.setTimeout(() => setCopied(false), 1600);
            })
            .catch(() => undefined);
        }}
      >
        {copied ? "Kopyalandı" : copyText ? "Mesajı kopyala" : "Kopyala"}
      </button>
    </div>
  );
}
