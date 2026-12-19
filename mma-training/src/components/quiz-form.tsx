"use client";

import { useState } from "react";
import Link from "next/link";
import type { QuizQuestion } from "@/content/quizzes";

export function QuizForm({ moduleId, questions }: { moduleId: number; questions: QuizQuestion[] }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{ passed: boolean; score?: number; bestScore?: number; total?: number } | null>(null);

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
      bestScore?: number;
      total?: number;
    };
    setPending(false);
    if (!response.ok || data.passed == null) {
      setError(data.error ?? "The quiz could not be graded.");
      return;
    }
    setResult(data.passed ? { passed: true, score: data.score, bestScore: data.bestScore, total: data.total } : { passed: false });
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
          {result.passed && result.score != null && result.bestScore != null ? (
            <p><strong>{result.score.toFixed(1)}%</strong> · Passing score. Best score kept: {result.bestScore.toFixed(1)}%.</p>
          ) : (
            <p>That was below the 80% passing score. Review the module and try again.</p>
          )}
          {result.passed ? <p><Link href={`/training/${moduleId}/attest`}>Sign the attestation</Link></p> : null}
        </div>
      ) : null}
      <button className="btn" type="submit" disabled={pending}>{pending ? "Grading…" : "Submit quiz"}</button>
    </form>
  );
}
