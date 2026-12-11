"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { api } from "@/lib/client.ts";
import { Notice } from "./Notice.tsx";

export function NewStudyForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError("");
    try {
      const { id } = await api<{ id: string }>("/api/studies", "POST", form);
      router.push(`/studies/${id}`);
    } catch (problem) {
      setError((problem as Error).message);
      setBusy(false);
    }
  }

  return (
    <form className="new-study" onSubmit={submit}>
      <label>
        What do you want to understand?
        <textarea name="goal" rows={3} required minLength={10} maxLength={400} placeholder="Why do hostel students skip breakfast in the mess?" />
      </label>
      <div className="two-fields">
        <label>
          Who will you ask?
          <input name="audience" maxLength={120} placeholder="Students in my hostel" />
        </label>
        <label>
          Language
          <select name="language" defaultValue="Hinglish">
            <option>Hinglish</option>
            <option>English</option>
            <option>Hindi</option>
          </select>
        </label>
      </div>
      <Notice>{error}</Notice>
      <button className="button" disabled={busy}>
        {busy ? "Writing your questions…" : "Write my questions"}
      </button>
      <p className="hint">No sign-up needed. You can edit the questions before anyone sees them.</p>
    </form>
  );
}
