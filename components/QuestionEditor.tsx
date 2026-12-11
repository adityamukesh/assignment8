"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/client.ts";
import type { Question } from "@/lib/types.ts";
import { Notice } from "./Notice.tsx";

type Props = { studyId: string; title: string; questions: Question[] };

export function QuestionEditor({ studyId, title: firstTitle, questions: firstQuestions }: Props) {
  const router = useRouter();
  const [title, setTitle] = useState(firstTitle);
  // Each row keeps its own key, so removing one does not mix up the text boxes.
  const [rows, setRows] = useState(firstQuestions.map((question, key) => ({ ...question, key })));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const change = (key: number, text: string) => setRows(rows.map((row) => (row.key === key ? { ...row, text } : row)));
  const remove = (key: number) => setRows(rows.filter((row) => row.key !== key));
  const add = () => setRows([...rows, { text: "", purpose: "", key: Math.max(-1, ...rows.map((row) => row.key)) + 1 }]);

  async function open() {
    setBusy(true);
    setError("");
    try {
      const questions = rows.map(({ text, purpose }) => ({ text, purpose }));
      await api(`/api/studies/${studyId}`, "PATCH", { title, questions, status: "open" });
      router.refresh();
    } catch (problem) {
      setError((problem as Error).message);
      setBusy(false);
    }
  }

  return (
    <section className="editor">
      <label>
        Title people will see
        <input value={title} maxLength={100} onChange={(event) => setTitle(event.target.value)} />
      </label>
      <ol>
        {rows.map((row, index) => (
          <li key={row.key}>
            <label>
              Question {index + 1}
              <textarea rows={2} maxLength={300} value={row.text} onChange={(event) => change(row.key, event.target.value)} />
            </label>
            {row.purpose && <p className="hint">Why ask this: {row.purpose}</p>}
            {rows.length > 1 && (
              <button type="button" className="link danger small" onClick={() => remove(row.key)}>
                Remove question {index + 1}
              </button>
            )}
          </li>
        ))}
      </ol>
      {rows.length < 8 && (
        <button type="button" className="button secondary" onClick={add}>
          Add a question
        </button>
      )}
      <Notice>{error}</Notice>
      <div className="editor-finish">
        <button className="button" disabled={busy} onClick={open}>
          {busy ? "Opening…" : "Open the study"}
        </button>
        <p className="hint">You get a link to share. The questions cannot be changed after this.</p>
      </div>
    </section>
  );
}
