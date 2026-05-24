import { randomBytes } from "crypto";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
const ALPHABET_LEN = ALPHABET.length; // 36
// 252 = 7 * 36 — largest multiple of 36 below 256, used to eliminate modulo bias
const UNBIASED_CEILING = Math.floor(256 / ALPHABET_LEN) * ALPHABET_LEN;

export const getRoomCode = (length: number = 8): string => {
  const result: string[] = [];
  while (result.length < length) {
    const bytes = randomBytes(length * 2);
    for (let i = 0; i < bytes.length && result.length < length; i++) {
      const b = bytes[i];
      if (b < UNBIASED_CEILING) {
        result.push(ALPHABET[b % ALPHABET_LEN]);
      }
    }
  }
  return result.join("");
};
