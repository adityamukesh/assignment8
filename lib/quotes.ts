// The quote checker.
//
// AI models sometimes invent or "improve" quotes. So every quote the AI gives is
// looked up in the real answer it claims to come from. If the words are not there,
// the quote is thrown away. Counts are also done here, never by the AI.

import type { Quote, Theme } from "./types.ts";

export type Answer = { ref: string; messageId: number; person: number; content: string };
export type ClaimedQuote = { ref: string; text: string };
export type ClaimedTheme = { title: string; explanation: string; quotes: ClaimedQuote[] };

const SHORTEST_QUOTE = 4; // characters

// Ignores differences that do not change the words: capitals, spacing, curly quotes.
function simplify(text: string) {
  return text
    .normalize("NFC")
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^["'.…\s]+|["'.…\s]+$/g, "");
}

// Returns the checked quote, or null if those words are not in that answer.
function findQuote(claim: ClaimedQuote, answers: Answer[]): Quote | null {
  const answer = answers.find((candidate) => candidate.ref === claim.ref);
  const words = simplify(claim.text);
  if (!answer || words.length < SHORTEST_QUOTE) return null;
  if (!simplify(answer.content).includes(words)) return null;
  return { text: claim.text.trim(), messageId: answer.messageId, person: answer.person };
}

export function checkQuotes(claims: ClaimedQuote[], answers: Answer[]): Quote[] {
  const real: Quote[] = [];
  for (const claim of claims) {
    const quote = findQuote(claim, answers);
    const repeated = real.some((other) => other.messageId === quote?.messageId);
    if (quote && !repeated) real.push(quote);
  }
  return real;
}

export function countInvented(claims: ClaimedQuote[], answers: Answer[]) {
  return claims.filter((claim) => findQuote(claim, answers) === null).length;
}

export function countPeople(quotes: Quote[]) {
  return new Set(quotes.map((quote) => quote.person)).size;
}

// Keeps only themes with at least one real quote, most common first.
export function checkThemes(claims: ClaimedTheme[], answers: Answer[]): Theme[] {
  return claims
    .map((claim) => {
      const quotes = checkQuotes(claim.quotes, answers);
      return { title: claim.title, explanation: claim.explanation, quotes, people: countPeople(quotes) };
    })
    .filter((theme) => theme.people > 0)
    .sort((a, b) => b.people - a.people);
}

// For each person, in order: how many themes were heard for the first time?
// When the last few numbers are 0, more interviews are unlikely to add much.
// Researchers call this "saturation".
export function newThemesPerInterview(themes: Theme[], peopleCount: number): number[] {
  const counts = new Array<number>(peopleCount).fill(0);
  for (const theme of themes) {
    const first = Math.min(...theme.quotes.map((quote) => quote.person));
    counts[first - 1] += 1;
  }
  return counts;
}
