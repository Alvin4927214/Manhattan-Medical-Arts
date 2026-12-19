"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PRACTICE, ROLES } from "@/content/practice";
export function ManagerSetup() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/manager/session", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        setup: true,
        code: form.get("code"),
        fullName: form.get("fullName"),
        email: form.get("email"),
        passphrase: form.get("passphrase"),
      }),
    });
    const data = (await response.json().catch(() => ({}))) as { error?: string };
    setPending(false);
    if (!response.ok) {
      setError(data.error ?? "Could not create the manager account.");
      return;
    }
    router.refresh();
  }

  return (
    <form className="stack" onSubmit={onSubmit}>
      <p>Create the first manager account. The setup code from the Secrets card is used only this once. After that, sign in with your email and personal passphrase.</p>
      <label>Setup code<input name="code" type="password" autoComplete="off" required /></label>
      <label>Full name<input name="fullName" required minLength={2} /></label>
      <label>Email<input name="email" type="email" required /></label>
      <label>Personal passphrase<input name="passphrase" type="password" required minLength={8} autoComplete="new-password" /></label>
      {error ? <p className="error">{error}</p> : null}
      <button className="btn" type="submit" disabled={pending}>{pending ? "Creating…" : "Create manager account"}</button>
    </form>
  );
}

export function ManagerSignIn() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/manager/session", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: form.get("email"), passphrase: form.get("passphrase") }),
    });
    const data = (await response.json().catch(() => ({}))) as { error?: string };
    setPending(false);
    if (!response.ok) {
      setError(data.error ?? "Could not open the dashboard.");
      return;
    }
    router.refresh();
  }

  return (
    <form className="stack" onSubmit={onSubmit}>
      <p>Alvin Singh signs in as pm2@mmedicalarts.com with the manager code from the Secrets card. Other managers use the passphrase created for them.</p>
      <label>Email<input name="email" type="email" required autoComplete="username" /></label>
      <label>Personal passphrase<input name="passphrase" type="password" required minLength={8} autoComplete="current-password" /></label>
      {error ? <p className="error">{error}</p> : null}
      <button className="btn" type="submit" disabled={pending}>{pending ? "Checking…" : "Open dashboard"}</button>
    </form>
  );
}

export function AddPerson() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [invite, setInvite] = useState("");
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/manager/staff", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        firstName: form.get("firstName"),
        lastName: form.get("lastName"),
        email: form.get("email"),
        office: form.get("office"),
        role: form.get("role"),
      }),
    });
    const data = (await response.json().catch(() => ({}))) as { error?: string; inviteCode?: string };
    setPending(false);
    if (!response.ok) {
      setError(data.error ?? "Could not add that person.");
      return;
    }
    if (data.inviteCode) setInvite(data.inviteCode);
    event.currentTarget.reset();
    router.refresh();
  }

  return (
    <form className="stack" onSubmit={onSubmit}>
      <h2>Add person</h2>
      <label>First name<input name="firstName" required minLength={1} /></label>
      <label>Last name<input name="lastName" required minLength={1} /></label>
      <label>Work email<input name="email" type="email" required /></label>
      <label>
        Office
        <select name="office" required defaultValue="manhattan">
          {PRACTICE.offices.map((office) => <option key={office.id} value={office.id}>{office.label}</option>)}
        </select>
      </label>
      <label>
        Role
        <select name="role" required defaultValue="ma">
          {ROLES.map((role) => <option key={role.id} value={role.id}>{role.label}</option>)}
        </select>
      </label>
      {invite ? <p className="callout">Invite code for this employee: <strong>{invite}</strong>. Copy it now and give it only to them. It is not shown again. Reissue a new code from their record if they need another one.</p> : null}
      {error ? <p className="error">{error}</p> : null}
      <button className="btn" type="submit" disabled={pending}>{pending ? "Saving…" : "Add person"}</button>
    </form>
  );
}

export function CsvImport() {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [issued, setIssued] = useState<{ email: string; fullName: string; inviteCode: string }[]>([]);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setMessage("");
    const csv = String(new FormData(event.currentTarget).get("csv") ?? "");
    const response = await fetch("/api/manager/staff", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ csv }),
    });
    const data = (await response.json().catch(() => ({}))) as { error?: string; created?: number; updated?: number; errors?: { line: number; message: string }[]; issued?: { email: string; fullName: string; inviteCode: string }[] };
    setPending(false);
    if (!response.ok) {
      setMessage(data.error ?? "Import failed.");
      return;
    }
    const problems = (data.errors ?? []).slice(0, 8).map((item) => `Line ${item.line}: ${item.message}`).join(" ");
    setIssued(data.issued ?? []);
    setMessage(`Added ${data.created ?? 0}, updated ${data.updated ?? 0}. ${problems}`);
    router.refresh();
  }

  return (
    <form className="stack" onSubmit={onSubmit}>
      <h2>Paste CSV</h2>
      <label>
        Roster
        <textarea name="csv" required spellCheck={false} placeholder={"full_name,email,office,role\nAda Lopez,ada@mmedicalarts.com,Manhattan,Medical Assistant / MA"} />
      </label>
      {message ? <p>{message}</p> : null}
      {issued.length > 0 ? (
        <div className="callout">
          <p>Copy these codes now. Each code is shown once and is not stored in a way that can be displayed again.</p>
          <ul>
            {issued.map((person) => <li key={person.email}>{person.fullName} ({person.email}): <strong>{person.inviteCode}</strong></li>)}
          </ul>
        </div>
      ) : null}
      <button className="btn-line" type="submit" disabled={pending}>{pending ? "Importing…" : "Import roster"}</button>
    </form>
  );
}

export function ResetDelete({ id, email, name }: { id: string; email: string; name: string }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function reset() {
    if (!window.confirm(`Reset all training records for ${name}? The profile stays. The hepatitis B election is cleared with the rest.`)) return;
    setPending(true);
    setError("");
    const response = await fetch(`/api/manager/staff/${id}`, { method: "POST" });
    setPending(false);
    if (!response.ok) {
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      setError(data.error ?? "Could not reset this record.");
      return;
    }
    router.refresh();
  }

  async function remove(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    const confirmEmail = String(new FormData(event.currentTarget).get("confirmEmail") ?? "");
    const response = await fetch(`/api/manager/staff/${id}`, {
      method: "DELETE",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ confirmEmail }),
    });
    setPending(false);
    if (!response.ok) {
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      setError(data.error ?? "Could not delete this record.");
      return;
    }
    router.push("/manager");
    router.refresh();
  }

  return (
    <div className="stack">
      <h2>Test run</h2>
      <p>Use this before rollout to wipe your own test employee. Reset keeps the name on the roster and clears quizzes, attestations, certificates, and the hepatitis B election. Delete removes the person entirely.</p>
      <button className="btn-line" type="button" onClick={reset} disabled={pending}>Reset training records</button>
      <form className="stack" onSubmit={remove}>
        <label>
          Type {email} to delete {name}
          <input name="confirmEmail" required autoComplete="off" />
        </label>
        <button className="btn-quiet" type="submit" disabled={pending}>Delete employee</button>
      </form>
      {error ? <p className="error">{error}</p> : null}
    </div>
  );
}

export function ExternalEditor({
  staffId,
  items,
}: {
  staffId: string;
  items: { id: string; title: string; onFile: boolean; completedOn: string; expiresOn: string; verifiedBy: string }[];
}) {
  const router = useRouter();
  const [message, setMessage] = useState("");

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const response = await fetch(`/api/manager/staff/${staffId}/external`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        requirementId: form.get("requirementId"),
        onFile: form.get("onFile") === "on",
        completedOn: form.get("completedOn"),
        expiresOn: form.get("expiresOn"),
        verifiedBy: form.get("verifiedBy"),
      }),
    });
    setMessage(response.ok ? "Credential note saved." : "Could not save that note.");
    if (response.ok) router.refresh();
  }

  return (
    <form className="stack" onSubmit={onSubmit}>
      <h2>External credential on file</h2>
      <label>
        Requirement
        <select name="requirementId" required defaultValue={items[0]?.id ?? ""}>
          {items.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
        </select>
      </label>
      <label className="choice"><input type="checkbox" name="onFile" /><span>Certificate or attestation is in the employee file</span></label>
      <label>Completed<input name="completedOn" placeholder="YYYY-MM-DD" maxLength={40} /></label>
      <label>Expires<input name="expiresOn" placeholder="YYYY-MM-DD" maxLength={40} /></label>
      <label>Verified by<input name="verifiedBy" maxLength={120} /></label>
      {message ? <p>{message}</p> : null}
      <button className="btn-line" type="submit">Save credential note</button>
    </form>
  );
}

export function InviteCode({ outstanding, redeemed, staffId }: { outstanding: boolean; redeemed: boolean; staffId: string }) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [used, setUsed] = useState(redeemed && !outstanding);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function reissue() {
    if (!window.confirm("Reissue this invite? Their current passphrase will stop working until they redeem the new code.")) return;
    setBusy(true);
    setError("");
    const response = await fetch(`/api/manager/staff/${staffId}/invite`, { method: "POST" });
    const data = (await response.json().catch(() => ({}))) as { error?: string; inviteCode?: string };
    setBusy(false);
    if (!response.ok || !data.inviteCode) {
      setError(data.error ?? "Could not reissue the invite.");
      return;
    }
    setCode(data.inviteCode);
    setUsed(false);
    router.refresh();
  }

  return (
    <div className="stack">
      <h2>Invite code</h2>
      {code ? <p>Copy this code now. It is not shown again.</p> : used ? <p>This employee has redeemed an invite and set a personal passphrase.</p> : outstanding ? <p>An invite is outstanding. Reissue it to copy a new code. The previous code cannot be displayed again.</p> : <p>No invite has been issued yet.</p>}
      {code ? (
        <label>
          Invite code
          <input readOnly value={code} onFocus={(event) => event.currentTarget.select()} />
        </label>
      ) : null}
      <button className="btn-line" type="button" onClick={reissue} disabled={busy}>{busy ? "Reissuing…" : "Reissue invite code"}</button>
      {error ? <p className="error">{error}</p> : null}
    </div>
  );
}

export function ManageManagers({ managers }: { managers: { id: string; email: string; fullName: string; primary: boolean }[] }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function add(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/manager/managers", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        fullName: form.get("fullName"),
        email: form.get("email"),
        passphrase: form.get("passphrase"),
      }),
    });
    const data = (await response.json().catch(() => ({}))) as { error?: string };
    setPending(false);
    if (!response.ok) {
      setError(data.error ?? "Could not add that manager.");
      return;
    }
    event.currentTarget.reset();
    router.refresh();
  }

  async function remove(id: string, email: string) {
    if (!window.confirm(`Remove manager ${email}?`)) return;
    const response = await fetch("/api/manager/managers", {
      method: "DELETE",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id }),
    });
    if (!response.ok) {
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      setError(data.error ?? "Could not remove that manager.");
      return;
    }
    router.refresh();
  }

  return (
    <div className="stack">
      <h2>Managers</h2>
      <ul>
        {managers.map((manager) => (
          <li key={manager.id}>
            {manager.fullName} ({manager.email}){manager.primary ? " · primary" : ""}
            {manager.primary ? null : <button className="btn-quiet" type="button" onClick={() => remove(manager.id, manager.email)}>Remove</button>}
          </li>
        ))}
      </ul>
      <form className="stack" onSubmit={add}>
        <h3>Add a manager</h3>
        <label>Full name<input name="fullName" required minLength={2} /></label>
        <label>Email<input name="email" type="email" required /></label>
        <label>Passphrase they will use<input name="passphrase" type="password" required minLength={8} autoComplete="new-password" /></label>
        {error ? <p className="error">{error}</p> : null}
        <button className="btn-line" type="submit" disabled={pending}>{pending ? "Saving…" : "Add manager"}</button>
      </form>
    </div>
  );
}

export function ManagerLogout() {
  const router = useRouter();
  return (
    <button
      className="btn-line"
      type="button"
      onClick={async () => {
        await fetch("/api/manager/session", { method: "DELETE" });
        router.refresh();
      }}
    >
      Lock dashboard
    </button>
  );
}
