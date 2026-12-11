import * as z from "zod";
import { readBody, route } from "@/lib/http.ts";
import { getOrCreateOwnerHash } from "@/lib/session.ts";
import { createStudy } from "@/lib/studies.ts";

export const maxDuration = 60;

const NewStudy = z.object({
  goal: z
    .string()
    .trim()
    .min(10, "Please describe what you want to understand in a few more words.")
    .max(400, "Please keep the goal under 400 characters."),
  audience: z.string().trim().max(120, "Please keep “who you will ask” under 120 characters.").default(""),
  language: z.enum(["English", "Hinglish", "Hindi"]),
});

// Create a study: the AI writes the questions, and the study is saved as a draft.
export const POST = route(async (request) => {
  const { goal, audience, language } = await readBody(request, NewStudy);
  const id = await createStudy(await getOrCreateOwnerHash(), goal, audience, language);
  return Response.json({ id }, { status: 201 });
});
