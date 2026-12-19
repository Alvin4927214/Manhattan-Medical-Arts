import "server-only";
import { QUIZZES } from "@/content/quizzes";
import { ANSWER_KEY } from "@/server/answer-key";

export type Grade = {
  correct: number;
  total: number;
  score: number;
  passed: boolean;
  missed: number[];
};

export function gradeModule(moduleId: number, selections: unknown): Grade | null {
  const key = ANSWER_KEY[moduleId];
  const questions = QUIZZES[moduleId];
  if (!key || !questions || key.length !== questions.length) return null;
  if (!Array.isArray(selections) || selections.length !== key.length) return null;
  const missed: number[] = [];
  let correct = 0;
  for (let i = 0; i < key.length; i += 1) {
    const choice = typeof selections[i] === "string" ? selections[i].trim().toUpperCase() : "";
    const allowed = questions[i].choices.some((c) => c.key === choice);
    if (allowed && choice === key[i]) correct += 1;
    else missed.push(i + 1);
  }
  const score = Math.round((correct / key.length) * 1000) / 10;
  return { correct, total: key.length, score, passed: correct / key.length >= 0.8, missed };
}
