"use client";

import { useEffect, useRef, useState } from "react";
import type { Language } from "@/lib/types.ts";

// Speech to text, using the one built into the browser (Chrome, Edge and Safari have it).
// TypeScript does not know this API yet, so only the parts used here are described.
type Recognition = {
  lang: string;
  start(): void;
  stop(): void;
  onresult: (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
  onerror: (event: { error: string }) => void;
  onend: () => void;
};

function getRecognition(): (new () => Recognition) | undefined {
  const browser = window as unknown as Record<string, new () => Recognition>;
  return browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
}

export function useDictation(language: Language, onWords: (words: string) => void) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState("");
  const current = useRef<Recognition | null>(null);

  useEffect(() => {
    setSupported(Boolean(getRecognition()));
    return () => current.current?.stop();
  }, []);

  function start() {
    const Recognition = getRecognition();
    if (!Recognition) return;
    const recognition = new Recognition();
    recognition.lang = language === "Hindi" ? "hi-IN" : "en-IN";
    recognition.onresult = (event) => onWords(Array.from(event.results, (result) => result[0].transcript).join(" "));
    recognition.onerror = ({ error }) => {
      if (error === "not-allowed") setError("The microphone is blocked. Allow it in your browser, or type instead.");
      else if (error !== "aborted" && error !== "no-speech") setError("Could not hear you. Please try again, or type instead.");
    };
    recognition.onend = () => setListening(false);
    setError("");
    setListening(true);
    current.current = recognition;
    recognition.start();
  }

  const stop = () => current.current?.stop();
  return { supported, listening, error, stop, toggle: () => (listening ? stop() : start()) };
}
