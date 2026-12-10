import { faultText, noteText } from "../../lib/messages";

export function Flash({ hata, durum }: { hata?: string; durum?: string }) {
  const fault = faultText(hata);
  const note = noteText(durum);
  return (
    <>
      {fault ? (
        <p className="flash bad" role="alert">
          {fault}
        </p>
      ) : null}
      {note ? (
        <p className="flash ok" role="status">
          {note}
        </p>
      ) : null}
    </>
  );
}
