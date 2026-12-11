import * as z from "zod";
import { readBody, route, UserError } from "@/lib/http.ts";
import { answerQuestion, getInterview, getInterviewView } from "@/lib/interviews.ts";
import type { StudyContext } from "@/lib/own-study.ts";
import { getInterviewSession } from "@/lib/session.ts";
import { getStudy } from "@/lib/studies.ts";

export const maxDuration = 60;

// answer: null means the person chose to skip the question.
const AnswerBody = z.object({
  answer: z.string().trim().min(1, "Please type an answer first.").max(2000, "Please keep your answer under 2,000 characters.").nullable(),
});

export const POST = route<StudyContext>(async (request, { params }) => {
  const { id } = await params;
  const session = await getInterviewSession(id);
  const interview = session && (await getInterview(session.id, session.tokenHash));
  const study = interview && (await getStudy(id));
  if (!interview || !study) throw new UserError(404, "We could not find your interview. Please open the link again.");

  if (interview.status === "active") {
    const { answer } = await readBody(request, AnswerBody);
    await answerQuestion(study, interview.id, answer);
  }
  return Response.json(await getInterviewView(interview.id));
});
