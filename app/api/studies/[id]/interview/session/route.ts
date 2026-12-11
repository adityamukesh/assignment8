import { route } from "@/lib/http.ts";
import type { StudyContext } from "@/lib/own-study.ts";
import { clearInterviewSession } from "@/lib/session.ts";

// Keeps the answers but lets the next person use the same phone.
export const DELETE = route<StudyContext>(async (_request, { params }) => {
  await clearInterviewSession((await params).id);
  return Response.json({ ok: true });
});
