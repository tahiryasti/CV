const ZONE = "Europe/Istanbul";

export function isRealYmd(ymd: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return false;
  const [year, month, day] = ymd.split("-").map(Number);
  if (!year || !month || !day) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

export function istanbulStamp(date: Date): { ymd: string; minute: number } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const read = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? "";
  let hour = Number(read("hour"));
  if (hour === 24) hour = 0;
  const minute = Number(read("minute"));
  return { ymd: `${read("year")}-${read("month")}-${read("day")}`, minute: hour * 60 + minute };
}

export function todayYmd(now = new Date()): string {
  return istanbulStamp(now).ymd;
}

export function atMinute(ymd: string, minute: number): Date {
  const hour = Math.floor(minute / 60);
  const min = minute % 60;
  return new Date(
    `${ymd}T${String(hour).padStart(2, "0")}:${String(min).padStart(2, "0")}:00+03:00`,
  );
}

export function addDays(ymd: string, days: number): string {
  const date = new Date(`${ymd}T12:00:00+03:00`);
  date.setUTCDate(date.getUTCDate() + days);
  return istanbulStamp(date).ymd;
}

export function weekdayOf(ymd: string): number {
  return new Date(`${ymd}T12:00:00+03:00`).getUTCDay();
}

export function candidateDays(now: Date, count = 14): string[] {
  const start = todayYmd(now);
  return Array.from({ length: count }, (_, index) => addDays(start, index));
}

export function labelMinute(minute: number): string {
  const hour = Math.floor(minute / 60);
  const min = minute % 60;
  return `${String(hour).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
}

export function parseClock(value: string): number | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
  const hour = match?.[1];
  const minute = match?.[2];
  if (!hour || !minute) return null;
  return Number(hour) * 60 + Number(minute);
}

export function parseMinute(value: string): number | null {
  if (!/^\d{1,4}$/.test(value)) return null;
  const minute = Number(value);
  if (!Number.isInteger(minute) || minute < 0 || minute >= 1440) return null;
  return minute;
}

export function capTr(value: string): string {
  if (!value) return value;
  return value.charAt(0).toLocaleUpperCase("tr-TR") + value.slice(1);
}

export function formatDay(ymd: string): string {
  const label = new Intl.DateTimeFormat("tr-TR", {
    timeZone: ZONE,
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(atMinute(ymd, 12 * 60));
  return capTr(label);
}

export function formatChip(ymd: string): { week: string; day: string } {
  const date = atMinute(ymd, 12 * 60);
  const week = new Intl.DateTimeFormat("tr-TR", { timeZone: ZONE, weekday: "short" }).format(date);
  const day = new Intl.DateTimeFormat("tr-TR", { timeZone: ZONE, day: "numeric", month: "short" }).format(date);
  return { week: capTr(week.replace(".", "")), day };
}

export function formatClock(date: Date): string {
  return new Intl.DateTimeFormat("tr-TR", {
    timeZone: ZONE,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date);
}
