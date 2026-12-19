"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PRACTICE, ROLES } from "@/content/practice";

export function SignInForm({
  email,
  initial,
}: {
  email: string;
  initial?: { firstName: string; lastName: string; office: string; role: string };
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
        email,
        office: form.get("office"),
        role: form.get("role"),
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
        <input name="email" type="email" value={email} readOnly />
      </label>
      <p className="fine">Training stays on the email for this sign-in. Another person’s work email cannot be opened here.</p>
      <label>
        Office
        <select name="office" required defaultValue={initial?.office ?? ""}>
          <option value="" disabled>Choose an office</option>
          {PRACTICE.offices.map((office) => (
            <option key={office.id} value={office.id}>{office.label}</option>
          ))}
        </select>
      </label>
      <label>
        Role
        <select name="role" required defaultValue={initial?.role ?? ""}>
          <option value="" disabled>Choose a role</option>
          {ROLES.map((role) => (
            <option key={role.id} value={role.id}>{role.label}</option>
          ))}
        </select>
      </label>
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
