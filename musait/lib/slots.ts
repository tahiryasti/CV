import { atMinute, isRealYmd, weekdayOf } from "./time";

export type HoursWindow = { weekday: number; start: number; end: number };
export type BusyInterval = { start: Date; end: Date };

export function slotsForDay(input: {
  ymd: string;
  now: Date;
  duration: number;
  step: number;
  hours: HoursWindow[];
  dayOffs: string[];
  busy: BusyInterval[];
  leadMinutes?: number;
}): number[] | "closed" {
  if (!isRealYmd(input.ymd)) return "closed";
  if (input.dayOffs.includes(input.ymd)) return "closed";
  if (input.step < 5 || input.duration < 5) return "closed";
  const hours = input.hours.find((row) => row.weekday === weekdayOf(input.ymd));
  if (!hours || hours.start >= hours.end) return "closed";
  const earliest = input.now.getTime() + (input.leadMinutes ?? 15) * 60_000;
  const slots: number[] = [];
  for (let minute = hours.start; minute + input.duration <= hours.end; minute += input.step) {
    const start = atMinute(input.ymd, minute);
    const end = new Date(start.getTime() + input.duration * 60_000);
    if (start.getTime() < earliest) continue;
    const overlaps = input.busy.some((item) => start < item.end && end > item.start);
    if (!overlaps) slots.push(minute);
  }
  return slots;
}
