"use client";

import { useState } from "react";
import Link from "next/link";
import type { QuizQuestion } from "@/content/quizzes";

export function QuizForm({ moduleId, questions }: { moduleId: number; questions: QuizQuestion[] }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{ score: number; passed: boolean; missed: number[]; bestScore: number; total: number } | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setPending(true);
    const form = new FormData(event.currentTarget);
    const selections = questions.map((_, index) => String(form.get(`q${index}`) ?? ""));
    const response = await fetch("/api/quiz", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ moduleId, selections }),
    });
    const data = (await response.json().catch(() => ({}))) as {
      error?: string;
      score?: number;
      passed?: boolean;
      missed?: number[];
      bestScore?: number;
      total?: number;
    };
    setPending(false);
    if (!response.ok || data.score == null || data.passed == null || !data.missed || data.bestScore == null || data.total == null) {
      setError(data.error ?? "The quiz could not be graded.");
      return;
    }
    setResult({ score: data.score, passed: data.passed, missed: data.missed, bestScore: data.bestScore, total: data.total });
  }

  return (
    <form className="quiz" onSubmit={onSubmit}>
      {questions.map((question, index) => (
        <fieldset className="question" key={question.prompt}>
          <p className="q-title">{index + 1}. {question.prompt}</p>
          {question.choices.map((choice) => (
            <label className="choice" key={choice.key}>
              <input type="radio" name={`q${index}`} value={choice.key} required />
              <span><strong>{choice.key}.</strong> {choice.text}</span>
            </label>
          ))}
        </fieldset>
      ))}
      {error ? <p className="error">{error}</p> : null}
      {result ? (
        <div className={result.passed ? "note" : "callout"}>
          <p><strong>{result.score.toFixed(1)}%</strong> · {result.passed ? "Passing score." : "Below the 80% passing score."}</p>
          <p>Best score kept: {result.bestScore.toFixed(1)}% of {result.total} questions.</p>
          {result.missed.length > 0 ? <p>Review questions {result.missed.join(", ")} in the module, then retake. The correct choices stay on the server.</p> : null}
          {result.passed ? <p><Link href={`/training/${moduleId}/attest`}>Sign the attestation</Link></p> : null}
        </div>
      ) : null}
      <button className="btn" type="submit" disabled={pending}>{pending ? "Grading…" : "Submit quiz"}</button>
    </form>
  );
}
