import type { InterviewWithMessages } from "@/lib/studies.ts";

export function Transcripts({ interviews }: { interviews: InterviewWithMessages[] }) {
  const finished = interviews.filter((interview) => interview.status === "done");
  const active = interviews.length - finished.length;

  return (
    <div className="transcripts">
      {active > 0 && (
        <p className="hint">
          {active} {active === 1 ? "interview is" : "interviews are"} not finished. They appear here, and count in the report, once they are done.
        </p>
      )}
      {finished.map((interview, index) => (
        <article key={interview.id}>
          <h2>
            Person {index + 1}
            {interview.name && <span> {interview.name}</span>}
          </h2>
          {interview.messages.map((message) => (
            <div key={message.id} id={`m${message.id}`} className="line">
              <p className={message.role === "ai" ? "asked" : message.kind === "skip" ? "said skipped" : "said"}>
                {message.kind === "skip" ? "Skipped" : message.content}
              </p>
              {message.reason && <p className="reason">Asked because: {message.reason}</p>}
            </div>
          ))}
        </article>
      ))}
    </div>
  );
}
