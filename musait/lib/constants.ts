export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export const TOKEN_RE = /^[A-Za-z0-9_-]{43}$/;

export const RESERVED_SLUGS = new Set([
  "giris",
  "kayit",
  "panel",
  "api",
  "musait",
  "ornek-atolye",
  "r",
  "b",
  "hesap",
  "admin",
  "login",
  "signup",
  "cikis",
]);
