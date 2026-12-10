export function one(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

export function cleanLine(value: string, max: number): string {
  return value.replace(/[\u0000-\u001F]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
}

export function cleanBlock(value: string, max: number): string {
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim().slice(0, max);
}

export function normalizeEmail(value: string): string | null {
  const email = value.trim().toLocaleLowerCase("en-US");
  if (email.length < 6 || email.length > 200) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  return email;
}

export function asInt(value: unknown): number {
  const number = typeof value === "number" ? value : Number(value);
  return Number.isFinite(number) ? number : 0;
}

export function asText(value: unknown): string {
  return typeof value === "string" ? value : String(value ?? "");
}

export function asDay(value: unknown): string | null {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(asText(value));
  return match?.[1] ?? null;
}
