import "server-only";

export function staffAccessSecret(): string | null {
  const secret = (process.env.MMA_TRAINING_STAFF_ACCESS_PASSWORD ?? process.env.MMA_STAFF_ACCESS_PASSWORD ?? "").trim();
  return secret === "" ? null : secret;
}
