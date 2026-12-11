import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AskBox } from "@/components/AskBox.tsx";
import { QuestionEditor } from "@/components/QuestionEditor.tsx";
import { ReportButton } from "@/components/ReportButton.tsx";
import { ReportView } from "@/components/ReportView.tsx";
import { SharePanel } from "@/components/SharePanel.tsx";
import { SiteHeader } from "@/components/SiteHeader.tsx";
import { StudyActions } from "@/components/StudyActions.tsx";
import { Transcripts } from "@/components/Transcripts.tsx";
import { getOwnerHash } from "@/lib/session.ts";
import { getLatestReport, getOwnStudy, listInterviews, MIN_INTERVIEWS } from "@/lib/studies.ts";

export const metadata: Metadata = { title: "Study" };

const VIEWS = ["report", "interviews", "questions"] as const;

export default async function StudyPage({ params, searchParams }: PageProps<"/studies/[id]">) {
  const study = await getOwnStudy((await params).id, await getOwnerHash());
  if (!study) notFound();

  if (study.status === "draft") {
    return (
      <>
        <SiteHeader />
        <main className="page">
          <h1>Check your questions</h1>
          <p className="lead">Goal: {study.goal}</p>
          <QuestionEditor studyId={study.id} title={study.title} questions={study.questions} />
          <StudyActions study={study} hasReport={false} />
        </main>
      </>
    );
  }

  const asked = (await searchParams).view;
  const view = VIEWS.find((name) => name === asked) ?? "report";
  const [interviews, latest] = await Promise.all([listInterviews(study.id), getLatestReport(study.id)]);
  const finished = interviews.filter((interview) => interview.status === "done").length;
  const isNew = latest ? finished - latest.report.interviewCount : 0;
  const base = `/studies/${study.id}`;

  return (
    <>
      <SiteHeader />
      <main className="page">
        <h1>{study.title}</h1>
        <p className="lead">{study.goal}</p>
        {study.status === "open" ? (
          <SharePanel studyId={study.id} title={study.title} />
        ) : (
          <p className="empty">This study is closed. Nobody new can answer it.</p>
        )}

        <nav className="tabs" aria-label="Study">
          {VIEWS.map((name) => (
            <Link key={name} href={`${base}?view=${name}`} aria-current={view === name ? "page" : undefined} scroll={false}>
              {name === "interviews" ? `Interviews (${finished})` : name === "report" ? "Report" : "Questions"}
            </Link>
          ))}
        </nav>

        {view === "report" && (
          <>
            {finished < MIN_INTERVIEWS ? (
              <p className="empty">
                {finished === 0 ? "No finished interviews yet." : "1 interview is finished."} The report needs at least{" "}
                {MIN_INTERVIEWS}, so there is something to compare.
              </p>
            ) : !latest ? (
              <div className="empty">
                <p>{finished} interviews are ready to read.</p>
                <ReportButton studyId={study.id} label="Find the themes" />
              </div>
            ) : (
              <>
                {isNew > 0 && (
                  <div className="empty">
                    <p>
                      {isNew} new {isNew === 1 ? "interview has" : "interviews have"} finished since this report.
                    </p>
                    <ReportButton studyId={study.id} label="Update the report" />
                  </div>
                )}
                <ReportView report={latest.report} transcripts={`${base}?view=interviews`} />
                <AskBox studyId={study.id} transcripts={`${base}?view=interviews`} />
              </>
            )}
          </>
        )}

        {view === "interviews" &&
          (interviews.length === 0 ? (
            <p className="empty">Nobody has answered yet. Share the link above to get started.</p>
          ) : (
            <Transcripts interviews={interviews} />
          ))}

        {view === "questions" && (
          <ol className="question-list">
            {study.questions.map((question) => (
              <li key={question.text}>
                {question.text}
                {question.purpose && <p className="hint">Why ask this: {question.purpose}</p>}
              </li>
            ))}
          </ol>
        )}

        <StudyActions study={study} hasReport={Boolean(latest)} />
      </main>
    </>
  );
}
