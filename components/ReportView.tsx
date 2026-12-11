import type { Report } from "@/lib/types.ts";
import { QuoteList } from "./QuoteList.tsx";

export function ReportView({ report, transcripts }: { report: Report; transcripts?: string }) {
  const { interviewCount: total } = report;
  return (
    <div className="report">
      <p className="summary">{report.summary}</p>

      {report.themes.length === 0 ? (
        <p className="empty">No theme had a quote that could be checked. Collect a few more interviews and try again.</p>
      ) : (
        <ol className="themes">
          {report.themes.map((theme) => (
            <li key={theme.title}>
              <h3>{theme.title}</h3>
              <p className="people">
                <span className="bar" aria-hidden="true">
                  <span style={{ width: `${(theme.people / total) * 100}%` }} />
                </span>
                {theme.people} of {total} people
              </p>
              <p>{theme.explanation}</p>
              <QuoteList quotes={theme.quotes} transcripts={transcripts} />
            </li>
          ))}
        </ol>
      )}

      <p className="checked">
        {report.quotesChecked} quotes were checked against the real answers.{" "}
        {report.quotesRemoved === 0
          ? "All of them matched."
          : `${report.quotesRemoved} did not match and ${report.quotesRemoved === 1 ? "was" : "were"} removed.`}
      </p>

      <NewThemes counts={report.newThemesPerInterview} />

      {report.nextSteps.length > 0 && (
        <section>
          <h2>What you could do next</h2>
          <ul className="next-steps">
            {report.nextSteps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

const ENOUGH = 3; // people in a row who added nothing new

// A small column chart: how many themes each person was the first to mention.
function NewThemes({ counts }: { counts: number[] }) {
  if (counts.every((count) => count === 0)) return null;
  const highest = Math.max(...counts);
  const last = counts.findLastIndex((count) => count > 0);
  const quiet = counts.length - 1 - last;

  return (
    <section className="new-themes">
      <h2>Have you heard enough?</h2>
      <p>
        {quiet >= ENOUGH
          ? `The last ${quiet} people raised no new theme, so more interviews may not add much.`
          : `New themes were still appearing at person ${last + 1} of ${counts.length}, so a few more interviews are worth it.`}
      </p>
      <figure>
        <figcaption>New themes first raised by each person</figcaption>
        <div className="columns" role="img" aria-label={counts.map((count, i) => `Person ${i + 1}: ${count}`).join(", ")}>
          {counts.map((count, i) => (
            <div key={i} className="column" data-tip={`Person ${i + 1}: ${count} new`}>
              {count > 0 && <b>{count}</b>}
              <span style={{ height: `${(count / highest) * 72}px` }} />
              <small>{i + 1}</small>
            </div>
          ))}
        </div>
      </figure>
    </section>
  );
}
