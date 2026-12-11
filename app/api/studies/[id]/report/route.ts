import { route } from "@/lib/http.ts";
import { requireOwnStudy, type StudyContext } from "@/lib/own-study.ts";
import { createReport } from "@/lib/studies.ts";

export const maxDuration = 120; // reading many interviews can take the AI a while

export const POST = route<StudyContext>(async (_request, context) => {
  const study = await requireOwnStudy(context);
  return Response.json(await createReport(study), { status: 201 });
});
