import Link from "next/link";
import { notFound } from "next/navigation";
import { QUIZZES } from "@/content/quizzes";
import { moduleById } from "@/content/catalog";
import { PASSING_PERCENT } from "@/content/practice";
import { requirePageGate } from "@/server/access";
import { progressFor } from "@/server/repo";
import { Shell } from "@/components/shell";
import { StaffLock } from "@/components/staff-lock";
import { QuizForm } from "@/components/quiz-form";

export default async function QuizPage({ params }: { params: Promise<{ id: string }> }) {
  const moduleId = Number((await params).id);
  const mod = moduleById(moduleId);
  const questions = QUIZZES[moduleId];
  if (!mod || !questions) notFound();
  const gate = await requirePageGate();
  if (gate.locked) return <StaffLock configured={gate.configured} />;
  const { ctx, staff } = gate;
  if (!staff) {
    return (
      <Shell viewer={ctx.viewer} staff={null}>
        <p><Link href="/">Sign in</Link> before the quiz.</p>
      </Shell>
    );
  }
  const progress = (await progressFor(staff.id)).find((item) => item.moduleId === moduleId);
  return (
    <Shell viewer={ctx.viewer} staff={staff} current="training">
      <p className="kicker"><Link href={`/training/${moduleId}`}>Back to Module {moduleId}</Link></p>
      <h1>Quiz · {mod.title}</h1>
      <p>Answer all {questions.length} questions. {PASSING_PERCENT}% is required. You can retake as many times as you need. Grading happens on the server, and the correct answers are not sent back.</p>
      {progress?.passed && progress.best != null ? <p>Best passing score on file: {progress.best.toFixed(1)}%.</p> : null}
      <QuizForm moduleId={moduleId} questions={questions} />
    </Shell>
  );
}
