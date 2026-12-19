import "server-only";
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

export function hashPassphrase(passphrase: string): { hash: string; salt: string } {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(passphrase, salt, 32).toString("hex");
  return { hash, salt };
}

export function verifyPassphrase(passphrase: string, hash: string, salt: string): boolean {
  if (!hash || !salt) return false;
  const next = scryptSync(passphrase, salt, 32);
  const prev = Buffer.from(hash, "hex");
  if (next.length !== prev.length) return false;
  return timingSafeEqual(next, prev);
}

export function newPassphrase(): string {
  return randomBytes(12).toString("base64url");
}

export function newInviteCode(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(10);
  return Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join("");
}
