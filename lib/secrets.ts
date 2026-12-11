import { createHash, randomBytes } from "node:crypto";

const LETTERS = "23456789abcdefghjkmnpqrstuvwxyz"; // no 0/o or 1/l/i, which look alike

// A short random id for links, such as /i/x7k2m9qa4t
export function newId(length = 10) {
  return Array.from(randomBytes(length), (byte) => LETTERS[byte % LETTERS.length]).join("");
}

// A long random secret that nobody can guess.
export function newSecret() {
  return randomBytes(24).toString("base64url");
}

// Only the hash is saved. Someone who reads the database still cannot log in with it.
export function hash(secret: string) {
  return createHash("sha256").update(secret).digest("hex");
}
