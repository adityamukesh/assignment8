"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/client.ts";
import { Notice } from "./Notice.tsx";

export function ReportButton({ studyId, label }: { studyId: string; label: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function create() {
    setBusy(true);
    setError("");
    try {
      await api(`/api/studies/${studyId}/report`, "POST");
      router.refresh();
    } catch (problem) {
      setError((problem as Error).message);
    }
    setBusy(false);
  }

  return (
    <div>
      <button className="button" disabled={busy} onClick={create}>
        {busy ? "Reading the interviews…" : label}
      </button>
      <Notice>{error}</Notice>
    </div>
  );
}
