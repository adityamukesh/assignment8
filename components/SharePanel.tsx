"use client";

import { useEffect, useState } from "react";

export function SharePanel({ studyId, title }: { studyId: string; title: string }) {
  const path = `/i/${studyId}`;
  const [link, setLink] = useState(path);
  const [copied, setCopied] = useState(false);

  useEffect(() => setLink(window.location.origin + path), [path]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      prompt("Copy this link:", link);
    }
  }

  const message = encodeURIComponent(`${title}\nA short chat interview, about 5 minutes: ${link}`);
  return (
    <section className="panel share">
      <label>
        Interview link to share
        <input readOnly value={link} onFocus={(event) => event.target.select()} />
      </label>
      <button className="button" onClick={copy}>
        {copied ? "Copied" : "Copy link"}
      </button>
      <a className="button secondary" href={`https://wa.me/?text=${message}`} target="_blank" rel="noreferrer">
        Share on WhatsApp
      </a>
    </section>
  );
}
