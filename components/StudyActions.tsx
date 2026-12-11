"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/client.ts";
import type { Study } from "@/lib/types.ts";
import { Notice } from "./Notice.tsx";

type Props = { study: Pick<Study, "id" | "status" | "report_public">; hasReport: boolean };

export function StudyActions({ study, hasReport }: Props) {
  const router = useRouter();
  const [error, setError] = useState("");

  async function run(action: () => Promise<unknown>) {
    setError("");
    try {
      await action();
    } catch (problem) {
      setError((problem as Error).message);
    }
  }

  const change = (changes: object) =>
    run(async () => {
      await api(`/api/studies/${study.id}`, "PATCH", changes);
      router.refresh();
    });

  const remove = () => {
    if (!confirm("Delete this study with all its interviews and reports? This cannot be undone.")) return;
    void run(async () => {
      await api(`/api/studies/${study.id}`, "DELETE");
      router.push("/studies");
      router.refresh();
    });
  };

  return (
    <section className="panel actions">
      <h2>Settings</h2>
      {study.status !== "draft" && (
        <button className="button secondary" onClick={() => change({ status: study.status === "open" ? "closed" : "open" })}>
          {study.status === "open" ? "Stop taking answers" : "Take answers again"}
        </button>
      )}
      {hasReport && (
        <button className="button secondary" onClick={() => change({ report_public: !study.report_public })}>
          {study.report_public ? "Make the report private" : "Make a public link to the report"}
        </button>
      )}
      {hasReport && study.report_public && (
        <a href={`/r/${study.id}`} target="_blank">
          Open the public report
        </a>
      )}
      <button className="link danger" onClick={remove}>
        Delete this study
      </button>
      <Notice>{error}</Notice>
    </section>
  );
}
