import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

const SCRYPT = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 } as const;

export const DUMMY_HASH = "scrypt$16384$8$1$w-1OCiGW9ytYfDQX4ymhvA$NGsmgquqBOQuCiO9TT_ahBK2gFqU0rpCs7muyiaDVUc";

type Parsed = { salt: string; hash: Buffer };

function parse(stored: string): Parsed | null {
  const match = /^scrypt\$16384\$8\$1\$([A-Za-z0-9_-]{16,64})\$([A-Za-z0-9_-]{20,128})$/.exec(stored);
  const salt = match?.[1];
  const hash = match?.[2];
  if (!salt || !hash) return null;
  const buffer = Buffer.from(hash, "base64url");
  if (buffer.length !== 32) return null;
  return { salt, hash: buffer };
}

function digest(password: string, salt: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, 32, SCRYPT, (error, key) => {
      if (error) reject(error);
      else resolve(key);
    });
  });
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("base64url");
  const hash = await digest(password, salt);
  return `scrypt$16384$8$1$${salt}$${hash.toString("base64url")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parsed = parse(stored);
  const use = parsed ?? parse(DUMMY_HASH);
  if (!use) return false;
  const actual = await digest(password, use.salt);
  const same = actual.length === use.hash.length && timingSafeEqual(actual, use.hash);
  return Boolean(parsed) && same;
}
