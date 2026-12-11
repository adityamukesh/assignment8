import type { Quote } from "@/lib/types.ts";

// Checked quotes, highlighted. With "transcripts" (the address of the interviews page)
// each one links to the full answer. The public report leaves it out.
export function QuoteList({ quotes, transcripts }: { quotes: Quote[]; transcripts?: string }) {
  return (
    <ul className="quotes">
      {quotes.map((quote) => (
        <li key={quote.messageId}>
          <q>
            <mark>{quote.text}</mark>
          </q>{" "}
          <span>{transcripts ? <a href={`${transcripts}#m${quote.messageId}`}>Person {quote.person}</a> : `Person ${quote.person}`}</span>
        </li>
      ))}
    </ul>
  );
}
