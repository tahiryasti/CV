"use client";

import { useEffect, useState } from "react";

export function PublicLink({ path }: { path: string }) {
  const [full, setFull] = useState(path);
  useEffect(() => {
    setFull(window.location.origin + path);
  }, [path]);
  return (
    <div className="linkbar">
      <a href={path}>{full}</a>
      <button
        className="btn btn-line"
        type="button"
        onClick={() => {
          navigator.clipboard?.writeText(full).catch(() => undefined);
        }}
      >
        Kopyala
      </button>
    </div>
  );
}
