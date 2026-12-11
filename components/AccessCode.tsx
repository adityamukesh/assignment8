"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { api } from "@/lib/client.ts";
import { Notice } from "./Notice.tsx";

// There are no passwords. A secret code in this browser's cookie opens the studies,
// and the same code can be pasted on another device.
export function AccessCode({ hasStudies }: { hasStudies: boolean }) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");

  async function show() {
    setError("");
    try {
      setCode((await api<{ code: string }>("/api/access", "GET")).code);
    } catch (problem) {
      setError((problem as Error).message);
    }
  }

  async function open(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (hasStudies && !confirm("Switch to the studies of this code? Save your current access code first, or you will lose access to the studies shown now.")) return;
    setError("");
    try {
      await api("/api/access", "POST", Object.fromEntries(new FormData(form)));
      form.reset();
      setCode("");
      router.refresh();
    } catch (problem) {
      setError((problem as Error).message);
    }
  }

  return (
    <section className="panel access">
      <h2>Use another device</h2>
      {hasStudies && (
        <div>
          <p>Your studies are kept in this browser. Save the access code to open them elsewhere. Anyone with the code can see them.</p>
          {code ? (
            <code className="code">{code}</code>
          ) : (
            <button className="button secondary" onClick={show}>
              Show my access code
            </button>
          )}
        </div>
      )}
      <form onSubmit={open}>
        <label>
          Open studies with a code
          <input name="code" required autoComplete="off" spellCheck={false} />
        </label>
        <button className="button secondary">Open</button>
      </form>
      <Notice>{error}</Notice>
    </section>
  );
}
