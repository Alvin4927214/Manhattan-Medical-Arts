"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function SignInForm({
  initial,
  inviteCode = "",
}: {
  initial?: { firstName: string; lastName: string; email: string; office: string; role: string };
  inviteCode?: string;
}) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setPending(true);
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/session", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        firstName: form.get("firstName"),
        lastName: form.get("lastName"),
        email: form.get("email"),
        passphrase: form.get("passphrase"),
        inviteCode: form.get("inviteCode"),
      }),
    });
    const data = (await response.json().catch(() => ({}))) as { error?: string };
    setPending(false);
    if (!response.ok) {
      setError(data.error ?? "Could not save your profile.");
      return;
    }
    router.push("/training");
    router.refresh();
  }

  return (
    <form className="stack" onSubmit={onSubmit}>
      <label>
        First name
        <input name="firstName" autoComplete="given-name" required minLength={1} maxLength={60} defaultValue={initial?.firstName} />
      </label>
      <label>
        Last name
        <input name="lastName" autoComplete="family-name" required minLength={1} maxLength={60} defaultValue={initial?.lastName} />
      </label>
      <label>
        Work email
        <input name="email" type="email" autoComplete="email" required maxLength={160} defaultValue={initial?.email} />
      </label>
      <label>
        Invite code
        <input name="inviteCode" autoComplete="off" defaultValue={inviteCode} placeholder="First visit only" />
      </label>
      <label>
        Personal passphrase
        <input name="passphrase" type="password" autoComplete="new-password" required minLength={8} />
      </label>
      <p className="fine">The first time, enter the invite code from your manager and choose a passphrase. Office and role stay as your manager set them. After that, the same passphrase opens only your record.</p>
      {error ? <p className="error">{error}</p> : null}
      <button className="btn" type="submit" disabled={pending}>{pending ? "Saving…" : initial ? "Save and continue" : "Start training"}</button>
    </form>
  );
}

export function SignOutButton() {
  const router = useRouter();
  return (
    <button
      className="btn-line"
      type="button"
      onClick={async () => {
        await fetch("/api/session", { method: "DELETE" });
        router.push("/");
        router.refresh();
      }}
    >
      Sign out of training
    </button>
  );
}
