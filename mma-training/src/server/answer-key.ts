import "server-only";

/** Sentinel so the production client bundle can be checked for an accidental leak. */
export const ANSWER_KEY_SENTINEL = "mma-answer-key-server-only-v2026";

/**
 * Correct option letters for Modules 1–9.
 * This module is imported only by the grading route. Do not import it from a client component.
 */
export const ANSWER_KEY: Record<number, readonly string[]> = {
  1: ["B", "B", "D", "B", "A", "B", "B", "C", "D", "C", "B", "B"],
  2: ["A", "B", "C", "C", "B", "C", "B", "C", "A", "B"],
  3: ["C", "B", "B", "B", "B", "B", "B", "B", "B", "B", "B"],
  4: ["B", "C", "C", "B", "A", "B", "B", "B", "B", "B"],
  5: ["B", "B", "A", "B", "B", "B", "B", "B", "B", "B"],
  6: ["B", "B", "B", "B", "B", "B", "C", "B", "B", "B"],
  7: ["B", "B", "C", "B", "B", "B", "B", "B"],
  8: ["B", "C", "B", "B", "B", "B", "B", "B", "B"],
  9: ["B", "B", "C", "B", "B", "B", "B", "A", "B", "B"],
};
