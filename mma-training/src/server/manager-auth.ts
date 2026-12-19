import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";

export type ManagerMode =
  | { mode: "code"; secret: string }
  | { mode: "published-missing" }
  | { mode: "local-preview" };

export function managerMode(): ManagerMode {
  const secret = (process.env.MMA_TRAINING_MANAGER_ACCESS_CODE ?? process.env.MMA_MANAGER_ACCESS_CODE ?? "").trim();
  const published = (process.env.CURSOR_APP_ID?.trim() ?? "") !== "";
  if (secret !== "") return { mode: "code", secret };
  if (published) return { mode: "published-missing" };
  return { mode: "local-preview" };
}

export function codeMatches(input: string, secret: string): boolean {
  const a = createHash("sha256").update(input, "utf8").digest();
  const b = createHash("sha256").update(secret, "utf8").digest();
  return timingSafeEqual(a, b);
}
