import * as z from "zod";
import { readBody, route } from "@/lib/http.ts";
import { requireOwnStudy, type StudyContext } from "@/lib/own-study.ts";
import { deleteStudy, updateStudy } from "@/lib/studies.ts";

const Changes = z.object({
  title: z.string().trim().min(1, "Please give the study a title.").max(100, "Please keep the title under 100 characters.").optional(),
  questions: z
    .array(
      z.object({
        text: z
          .string()
          .trim()
          .min(5, "One of the questions is empty or too short.")
          .max(300, "Please keep each question under 300 characters."),
        purpose: z.string().trim().max(200).default(""),
      }),
    )
    .min(1, "Please keep at least one question.")
    .max(8, "Please use 8 questions or fewer, so people finish the interview.")
    .optional(),
  status: z.enum(["open", "closed"]).optional(),
  report_public: z.boolean().optional(),
});

export const PATCH = route<StudyContext>(async (request, context) => {
  const study = await requireOwnStudy(context);
  await updateStudy(study, await readBody(request, Changes));
  return Response.json({ ok: true });
});

export const DELETE = route<StudyContext>(async (_request, context) => {
  const study = await requireOwnStudy(context);
  await deleteStudy(study.id);
  return Response.json({ ok: true });
});
