import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

import { promisify } from "node:util";

const deriveKey = promisify(scrypt);

const KEY_LENGTH = 64;

export const DEMO_EMAIL = "admin@monolith.test";

export const DEMO_PASSWORD = "MonolithDemo123!";

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(32).toString("hex");

  const key = (await deriveKey(password, salt, KEY_LENGTH)) as Buffer;

  return `scrypt:${salt}:${key.toString("hex")}`;
}

export async function verifyPassword(
  password: string,
  storedHash: string,
): Promise<boolean> {
  const [algorithm, salt, hash, extra] = storedHash.split(":");

  if (
    algorithm !== "scrypt" ||
    !salt ||
    !hash ||
    extra !== undefined ||
    !/^[a-f0-9]{64}$/.test(salt) ||
    !/^[a-f0-9]{128}$/.test(hash)
  ) {
    return false;
  }

  try {
    const expected = Buffer.from(hash, "hex");

    const actual = (await deriveKey(password, salt, KEY_LENGTH)) as Buffer;

    return timingSafeEqual(expected, actual);
  } catch {
    return false;
  }
}
