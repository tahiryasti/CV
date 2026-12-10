export function uniqueField(error: unknown): "email" | "slug" | "other" | null {
  if (typeof error !== "object" || error === null || !("code" in error)) return null;
  if ((error as { code?: string }).code !== "23505") return null;
  const detail = "detail" in error ? String((error as { detail?: unknown }).detail ?? "") : "";
  if (detail.includes("(email)")) return "email";
  if (detail.includes("(slug)")) return "slug";
  return "other";
}
