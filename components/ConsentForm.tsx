"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { api } from "@/lib/client.ts";
import { Notice } from "./Notice.tsx";

export function ConsentForm({ studyId }: { studyId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function start(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError("");
    try {
      await api(`/api/studies/${studyId}/interview`, "POST", form);
      router.refresh(); // the page now finds the interview and shows the chat
    } catch (problem) {
      setError((problem as Error).message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={start}>
      <label>
        Your first name (optional)
        <input name="name" maxLength={60} autoComplete="given-name" />
      </label>
      <Notice>{error}</Notice>
      <button className="button" disabled={busy}>
        {busy ? "Starting…" : "I agree, start the interview"}
      </button>
    </form>
  );
}
