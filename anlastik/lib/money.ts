export function parseLira(value: string): number | null {
  let cleaned = value.trim().replace(/\s/g, "").replace("₺", "").replace(/tl/i, "");
  if (!cleaned) return null;
  if (cleaned.includes(",") && cleaned.includes(".")) cleaned = cleaned.replace(/\./g, "").replace(",", ".");
  else if (cleaned.includes(",")) cleaned = cleaned.replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(cleaned)) cleaned = cleaned.replace(/\./g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const [whole, frac = ""] = cleaned.split(".");
  if (!whole || whole.length > 9) return null;
  const kurus = Number(whole) * 100 + Number(frac.padEnd(2, "0"));
  if (!Number.isSafeInteger(kurus) || kurus < 0 || kurus > 100_000_000) return null;
  return kurus;
}

export function formatLira(kurus: number): string {
  return new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY" }).format(kurus / 100);
}

export function todayYmd(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Istanbul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function plusDays(days: number, now = new Date()): string {
  const date = new Date(`${todayYmd(now)}T12:00:00+03:00`);
  date.setUTCDate(date.getUTCDate() + days);
  return todayYmd(date);
}

export function formatDay(ymd: string): string {
  const [year, month, day] = ymd.split("-").map(Number);
  if (!year || !month || !day) return ymd;
  return new Intl.DateTimeFormat("tr-TR", {
    timeZone: "Europe/Istanbul",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(`${ymd}T12:00:00+03:00`));
}
