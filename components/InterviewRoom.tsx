"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { api } from "@/lib/client.ts";
import type { InterviewView } from "@/lib/interviews.ts";
import type { Language } from "@/lib/types.ts";
import { Notice } from "./Notice.tsx";
import { useDictation } from "./useDictation.ts";

type Props = { studyId: string; title: string; questionCount: number; language: Language; first: InterviewView };

export function InterviewRoom({ studyId, title, questionCount, language, first }: Props) {
  const router = useRouter();
  const [view, setView] = useState(first);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState<string | null>(null); // the answer on its way, "" for a skip
  const [error, setError] = useState("");
  const inFlight = useRef(false); // changes at once, so a fast double tap sends only one answer
  const endRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLTextAreaElement>(null);
  const dictation = useDictation(language, (words) => setDraft((text) => (text ? `${text} ${words}` : words)));

  const done = view.status === "done";
  const url = `/api/studies/${studyId}/interview`;

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [view, sending]);

  async function send(answer: string | null) {
    if (inFlight.current) return;
    inFlight.current = true;
    dictation.stop();
    setError("");
    setSending(answer ?? "");
    setDraft("");
    try {
      setView(await api<InterviewView>(`${url}/answers`, "POST", { answer }));
      boxRef.current?.focus();
    } catch (problem) {
      setError((problem as Error).message);
      setDraft(answer ?? ""); // give the text back so nothing is lost
    }
    setSending(null);
    inFlight.current = false;
  }

  // The page was closed before the reply arrived. Ask for the missing reply.
  const waiting = !done && view.lines.at(-1)?.role === "person";
  useEffect(() => {
    if (waiting) void send(null);
  }, []);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (draft.trim()) void send(draft.trim());
  }

  function onKeyDown(event: KeyboardEvent) {
    const typing = event.nativeEvent.isComposing; // still choosing a Hindi letter
    if (event.key === "Enter" && !event.shiftKey && !typing && matchMedia("(pointer: fine)").matches) submit(event);
  }

  async function withdraw() {
    if (!confirm("Delete all your answers? This cannot be undone.")) return;
    try {
      await api(url, "DELETE");
      router.refresh();
    } catch (problem) {
      setError((problem as Error).message);
    }
  }

  async function nextPerson() {
    try {
      await api(`${url}/session`, "DELETE");
      router.refresh();
    } catch (problem) {
      setError((problem as Error).message);
    }
  }

  const asked = Math.min(view.questionIndex + 1, questionCount);

  return (
    <div className="room">
      <header className="room-header">
        <p>{title}</p>
        <p className="room-progress">{done ? "Finished" : `Question ${asked} of ${questionCount}`}</p>
        <progress value={done ? questionCount : asked - 1} max={questionCount} aria-label="Interview progress" />
      </header>

      <div className="room-lines" role="log" aria-live="polite">
        {view.lines.map((line) => (
          <p key={line.id} className={line.role === "ai" ? "asked" : line.kind === "skip" ? "said skipped" : "said"}>
            {line.kind === "skip" ? "Skipped" : line.content}
          </p>
        ))}
        {sending && <p className="said">{sending}</p>}
        {sending !== null && (
          <p className="thinking">
            <span className="visually-hidden">Reading your answer</span>
            <i />
            <i />
            <i />
          </p>
        )}
        {done && (
          <div className="room-done">
            <p>Your answers are saved. You can close this page.</p>
            <button className="button secondary" onClick={nextPerson}>
              Let someone else answer on this phone
            </button>
            <button className="link danger" onClick={withdraw}>
              Delete my answers
            </button>
            <Notice>{error}</Notice>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {!done && (
        <form className="composer" onSubmit={submit}>
          <Notice>{error || dictation.error}</Notice>
          <label htmlFor="answer" className="visually-hidden">
            Your answer
          </label>
          <textarea
            id="answer"
            ref={boxRef}
            rows={2}
            maxLength={2000}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={onKeyDown}
            placeholder={dictation.listening ? "Listening…" : "Type your answer"}
          />
          <div className="composer-actions">
            <button type="button" className="link" disabled={sending !== null} onClick={() => send(null)}>
              Skip this question
            </button>
            {dictation.supported && (
              <button type="button" className="button secondary" aria-pressed={dictation.listening} onClick={dictation.toggle}>
                {dictation.listening ? "Stop" : "Speak"}
              </button>
            )}
            <button className="button" disabled={sending !== null || !draft.trim()}>
              Send
            </button>
          </div>
          <button type="button" className="link danger small" onClick={withdraw}>
            Stop and delete my answers
          </button>
        </form>
      )}
    </div>
  );
}
