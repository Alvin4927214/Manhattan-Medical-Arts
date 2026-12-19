"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FEEDBACK_ITEMS } from "@/content/lessons";

const SCALES = [
  ["strongly_agree", "Strongly agree"],
  ["agree", "Agree"],
  ["disagree", "Disagree"],
  ["strongly_disagree", "Strongly disagree"],
] as const;

const DECLINE =
  "I understand that due to my occupational exposure to blood or other potentially infectious materials I may be at risk of acquiring hepatitis B virus (HBV) infection. I have been given the opportunity to be vaccinated with hepatitis B vaccine, at no charge to myself. However, I decline hepatitis B vaccination at this time. I understand that by declining this vaccine, I continue to be at risk of acquiring hepatitis B, a serious disease. If in the future I continue to have occupational exposure to blood or other potentially infectious materials and I want to be vaccinated with hepatitis B vaccine, I can receive the vaccination series at no charge to me.";

export function AttestForm({
  moduleId,
  checks,
  firstName,
  lastName,
}: {
  moduleId: number;
  checks: { id: string; label: string }[];
  firstName: string;
  lastName: string;
}) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [election, setElection] = useState("accept");

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const acks = checks.map((check) => check.id).filter((id) => form.get(id) === "on");
    const payload: Record<string, unknown> = {
      moduleId,
      signedFirst: form.get("signedFirst"),
      signedLast: form.get("signedLast"),
      acks,
    };
    if (moduleId === 1) {
      const feedback: Record<string, string> = {};
      for (const item of FEEDBACK_ITEMS) feedback[item.id] = String(form.get(item.id) ?? "");
      for (const key of ["useful", "unclear", "future", "language"]) feedback[key] = String(form.get(key) ?? "");
      payload.feedback = feedback;
    }
    if (moduleId === 3) {
      payload.hepB = {
        election: form.get("election"),
        alreadyDates: form.get("alreadyDates"),
        ackDecline: form.get("ackDecline") === "on",
        signedFirst: form.get("hepFirst"),
        signedLast: form.get("hepLast"),
      };
    }
    const response = await fetch("/api/attest", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = (await response.json().catch(() => ({}))) as { error?: string };
    setPending(false);
    if (!response.ok) {
      setError(data.error ?? "The attestation could not be saved.");
      return;
    }
    router.refresh();
  }

  return (
    <form className="stack" onSubmit={onSubmit}>
      {checks.map((check) => (
        <label className="choice" key={check.id}>
          <input type="checkbox" name={check.id} required />
          <span>{check.label}</span>
        </label>
      ))}
      {moduleId === 1 ? (
        <div className="stack">
          <h2>Training feedback</h2>
          <p>New York asks for a way to comment on the training. Your name is already on the attestation.</p>
          {FEEDBACK_ITEMS.map((item) => (
            <fieldset className="question" key={item.id}>
              <legend>{item.label}</legend>
              <div className="scale">
                {SCALES.map(([value, label]) => (
                  <label className="choice" key={value}>
                    <input type="radio" name={item.id} value={value} required />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
          <label>What was most useful?<textarea name="useful" maxLength={2000} /></label>
          <label>What was unclear or missing?<textarea name="unclear" maxLength={2000} /></label>
          <label>A situation future training should address<textarea name="future" maxLength={2000} /></label>
          <label>I would prefer these materials in<input name="language" maxLength={120} placeholder="English" /></label>
        </div>
      ) : null}
      {moduleId === 3 ? (
        <fieldset className="hep">
          <legend>Confidential hepatitis B vaccine election</legend>
          <p>This choice is stored on your individual record only. It is left out of the general compliance CSV.</p>
          {[
            ["accept", "I accept the hepatitis B vaccination series at no cost to me."],
            ["already", "I already completed the series or antibody testing shows immunity."],
            ["contraindicated", "The vaccine is medically contraindicated for me."],
            ["decline", "I decline vaccination at this time and adopt the OSHA statement."],
          ].map(([value, label]) => (
            <label className="choice" key={value}>
              <input type="radio" name="election" value={value} checked={election === value} onChange={() => setElection(value)} required />
              <span>{label}</span>
            </label>
          ))}
          {election === "already" ? (
            <label>Dates or documentation note<input name="alreadyDates" maxLength={200} /></label>
          ) : (
            <input type="hidden" name="alreadyDates" value="" />
          )}
          {election === "decline" ? (
            <>
              <p>{DECLINE}</p>
              <label className="choice">
                <input type="checkbox" name="ackDecline" required />
                <span>I adopt the statement above.</span>
              </label>
            </>
          ) : null}
          <p>Sign the election with your first and last name.</p>
          <label>First name<input name="hepFirst" required autoComplete="given-name" /></label>
          <label>Last name<input name="hepLast" required autoComplete="family-name" /></label>
        </fieldset>
      ) : null}
      <p>Type your first and last name to sign. The certificate prints {firstName} {lastName}.</p>
      <label>
        First name
        <input name="signedFirst" required autoComplete="given-name" />
      </label>
      <label>
        Last name
        <input name="signedLast" required autoComplete="family-name" />
      </label>
      <p className="fine">The signature time is recorded in Eastern Time.</p>
      {error ? <p className="error">{error}</p> : null}
      <button className="btn" type="submit" disabled={pending}>{pending ? "Signing…" : "Sign attestation"}</button>
    </form>
  );
}
