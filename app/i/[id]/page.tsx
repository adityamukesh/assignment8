import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ConsentForm } from "@/components/ConsentForm.tsx";
import { InterviewRoom } from "@/components/InterviewRoom.tsx";
import { getInterview, getInterviewView } from "@/lib/interviews.ts";
import { getInterviewSession } from "@/lib/session.ts";
import { getStudy } from "@/lib/studies.ts";

export const metadata: Metadata = { title: "Interview", robots: { index: false } };

export default async function InterviewPage({ params }: PageProps<"/i/[id]">) {
  const study = await getStudy((await params).id);
  if (!study || study.status === "draft") notFound();

  const session = await getInterviewSession(study.id);
  const interview = session && (await getInterview(session.id, session.tokenHash));
  if (interview) {
    return (
      <InterviewRoom
        key={interview.id}
        studyId={study.id}
        title={study.title}
        questionCount={study.questions.length}
        language={study.language}
        first={await getInterviewView(interview.id)}
      />
    );
  }

  return (
    <main className="consent">
      <h1>{study.title}</h1>
      {study.status === "closed" ? (
        <p>This study has closed and is not taking new answers. Thank you for your interest.</p>
      ) : (
        <>
          <p className="lead">You will chat with an AI interviewer for about five minutes. There are no right or wrong answers.</p>
          <ul>
            <li>You can skip any question, stop at any time, and delete your answers.</li>
            <li>The person running this study will read your answers. Short quotes may appear in a report, without your name.</li>
            <li>
              Google’s Gemini AI reads your answers to run the interview, and Google may use them to improve its products. Please
              leave out phone numbers, addresses and other private details.
            </li>
          </ul>
          <ConsentForm studyId={study.id} />
        </>
      )}
    </main>
  );
}
