import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";

export function managerSetupSecret(): string | null {
  const secret = (process.env.MMA_TRAINING_MANAGER_ACCESS_CODE ?? process.env.MMA_MANAGER_ACCESS_CODE ?? "").trim();
  return secret === "" ? null : secret;
}

export function codeMatches(input: string, secret: string): boolean {
  const a = createHash("sha256").update(input, "utf8").digest();
  const b = createHash("sha256").update(secret, "utf8").digest();
  return timingSafeEqual(a, b);
}
