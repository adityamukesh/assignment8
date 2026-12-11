"use client";

import { useState, type FormEvent } from "react";
import type { AskResult } from "@/lib/analyst.ts";
import { api } from "@/lib/client.ts";
import { Notice } from "./Notice.tsx";
import { QuoteList } from "./QuoteList.tsx";

export function AskBox({ studyId, transcripts }: { studyId: string; transcripts: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<(AskResult & { question: string }) | null>(null);

  async function ask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const question = String(new FormData(event.currentTarget).get("question"));
    setBusy(true);
    setError("");
    try {
      setResult({ ...(await api<AskResult>(`/api/studies/${studyId}/ask`, "POST", { question })), question });
    } catch (problem) {
      setError((problem as Error).message);
    }
    setBusy(false);
  }

  return (
    <section className="ask">
      <h2>Ask your interviews</h2>
      <form onSubmit={ask}>
        <label htmlFor="question" className="visually-hidden">
          Your question
        </label>
        <input id="question" name="question" required minLength={5} maxLength={300} placeholder="What would make them come earlier?" />
        <button className="button" disabled={busy}>
          {busy ? "Reading…" : "Ask"}
        </button>
      </form>
      <Notice>{error}</Notice>
      {result && (
        <div className="ask-result" aria-live="polite">
          <h3>{result.question}</h3>
          <p>{result.found ? result.answer : "The interviews do not answer this. You could ask it in your next study."}</p>
          {result.found && <QuoteList quotes={result.quotes} transcripts={transcripts} />}
        </div>
      )}
    </section>
  );
}
