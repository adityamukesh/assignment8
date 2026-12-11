import * as z from "zod";
import { readBody, route, UserError } from "@/lib/http.ts";
import { getInterview, startInterview, withdrawInterview } from "@/lib/interviews.ts";
import type { StudyContext } from "@/lib/own-study.ts";
import { clearInterviewSession, getInterviewSession, setInterviewSession } from "@/lib/session.ts";
import { getStudy } from "@/lib/studies.ts";

const Start = z.object({ name: z.string().trim().max(60, "Please use a shorter name.").default("") });

// A person agrees to take part and starts their interview.
export const POST = route<StudyContext>(async (request, { params }) => {
  const study = await getStudy((await params).id);
  if (!study) throw new UserError(404, "This study does not exist any more.");
  const { name } = await readBody(request, Start);
  const { id, secret } = await startInterview(study, name);
  await setInterviewSession(study.id, id, secret);
  return Response.json({ ok: true }, { status: 201 });
});

// A person takes their answers back.
export const DELETE = route<StudyContext>(async (_request, { params }) => {
  const { id } = await params;
  const session = await getInterviewSession(id);
  const interview = session && (await getInterview(session.id, session.tokenHash));
  if (interview) await withdrawInterview(interview);
  await clearInterviewSession(id);
  return Response.json({ ok: true });
});
