import Link from "next/link";
import { notFound } from "next/navigation";
import { QUIZZES } from "@/content/quizzes";
import { moduleById } from "@/content/catalog";
import { PASSING_PERCENT } from "@/content/practice";
import { pageStaff, pageViewer } from "@/server/access";
import { progressFor } from "@/server/repo";
import { Shell, SignedOut } from "@/components/shell";
import { QuizForm } from "@/components/quiz-form";

export default async function QuizPage({ params }: { params: Promise<{ id: string }> }) {
  const moduleId = Number((await params).id);
  const mod = moduleById(moduleId);
  const questions = QUIZZES[moduleId];
  if (!mod || !questions) notFound();
  const viewer = await pageViewer();
  if (!viewer.ok) return <SignedOut reason={viewer.reason} />;
  const staff = await pageStaff(viewer.viewer.stage);
  if (!staff) {
    return (
      <Shell viewer={viewer.viewer} staff={null}>
        <p><Link href="/">Sign in</Link> before the quiz.</p>
      </Shell>
    );
  }
  const progress = (await progressFor(staff.id)).find((item) => item.moduleId === moduleId);
  return (
    <Shell viewer={viewer.viewer} staff={staff} current="training">
      <p className="kicker"><Link href={`/training/${moduleId}`}>Back to Module {moduleId}</Link></p>
      <h1>Quiz · {mod.title}</h1>
      <p>Answer all {questions.length} questions. {PASSING_PERCENT}% is required. You can retake as many times as you need. Grading happens on the server, and the correct answers are not sent back.</p>
      {progress?.best != null ? <p>Best score on file: {progress.best.toFixed(1)}%.</p> : null}
      <QuizForm moduleId={moduleId} questions={questions} />
    </Shell>
  );
}
