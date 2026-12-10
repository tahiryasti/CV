import { addDays, formatDay, labelMinute } from "./time";

export function firstOpening(
  days: readonly string[],
  slotsFor: (day: string) => number[] | "closed" | undefined,
): { ymd: string; minute: number } | null {
  for (const day of days) {
    const slots = slotsFor(day);
    if (!Array.isArray(slots) || slots.length === 0) continue;
    const minute = slots[0];
    if (minute === undefined) continue;
    return { ymd: day, minute };
  }
  return null;
}

export function openingPhrase(ymd: string, minute: number, today: string): string {
  const clock = labelMinute(minute);
  if (ymd === today) return `bugün ${clock}`;
  if (ymd === addDays(today, 1)) return `yarın ${clock}`;
  return `${formatDay(ymd)} ${clock}`;
}

export function shareLine(phrase: string, serviceName: string): string {
  return `En yakın boşluk ${phrase}, ${serviceName}. Saati sen seç:`;
}
