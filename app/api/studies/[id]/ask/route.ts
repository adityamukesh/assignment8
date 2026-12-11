import * as z from "zod";
import { askInterviews } from "@/lib/analyst.ts";
import { readBody, route } from "@/lib/http.ts";
import { requireOwnStudy, type StudyContext } from "@/lib/own-study.ts";
import { getTranscripts } from "@/lib/studies.ts";

export const maxDuration = 120;

const Ask = z.object({
  question: z.string().trim().min(5, "Please type a longer question.").max(300, "Please keep the question under 300 characters."),
});

export const POST = route<StudyContext>(async (request, context) => {
  const study = await requireOwnStudy(context);
  const { question } = await readBody(request, Ask);
  return Response.json(await askInterviews(study, await getTranscripts(study.id), question));
});
