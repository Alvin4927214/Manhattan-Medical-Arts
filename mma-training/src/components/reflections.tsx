"use client";

import { useState } from "react";

export function Reflections({
  moduleId,
  prompts,
  initial,
}: {
  moduleId: number;
  prompts: { id: string; label: string }[];
  initial: Record<string, string>;
}) {
  const [status, setStatus] = useState("");
  const [pending, setPending] = useState(false);
  if (prompts.length === 0) return null;

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setStatus("");
    const form = new FormData(event.currentTarget);
    const entries = prompts.map((prompt) => ({ id: prompt.id, body: String(form.get(prompt.id) ?? "") }));
    const response = await fetch("/api/reflections", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ moduleId, entries }),
    });
    setPending(false);
    setStatus(response.ok ? "Saved. The Practice Manager can review these with you." : "Could not save just now.");
  }

  return (
    <form className="stack" onSubmit={onSubmit}>
      <h2>Your notes</h2>
      <p>These answers are for discussion. They are not graded.</p>
      {prompts.map((prompt) => (
        <label className="prompt" key={prompt.id}>
          {prompt.label}
          <textarea name={prompt.id} maxLength={4000} defaultValue={initial[prompt.id] ?? ""} />
        </label>
      ))}
      <div className="actions">
        <button className="btn-line" type="submit" disabled={pending}>{pending ? "Saving…" : "Save notes"}</button>
        {status ? <p className={status.startsWith("Saved") ? "ok" : "error"}>{status}</p> : null}
      </div>
    </form>
  );
}
