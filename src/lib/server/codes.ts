import "server-only";
import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { authSecret } from "./config";

export const newCode = () => String(randomInt(0, 1_000_000)).padStart(6, "0");

/** Codes are stored as keyed hashes bound to their purpose, so a database leak doesn't reveal them. */
export const hashCode = (scope: string, code: string) => createHmac("sha256", authSecret()).update(`${scope}:${code}`).digest("hex");

export const codeMatches = (scope: string, code: string, hash: string) =>
  timingSafeEqual(Buffer.from(hashCode(scope, code), "hex"), Buffer.from(hash, "hex"));

const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
export const randomRef = (length: number) => Array.from({ length }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
