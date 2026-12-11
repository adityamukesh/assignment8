import * as z from "zod";
import { readBody, route, UserError } from "@/lib/http.ts";
import { hash } from "@/lib/secrets.ts";
import { getAccessCode, setAccessCode } from "@/lib/session.ts";
import { listStudies } from "@/lib/studies.ts";

// Shows the code for this browser, so the owner can save it.
export const GET = route(async () => {
  const code = await getAccessCode();
  if (!code) throw new UserError(404, "Create a study first. You will get an access code with it.");
  return Response.json({ code });
});

// Opens the owner's studies on another device.
export const POST = route(async (request) => {
  const { code } = await readBody(request, z.object({ code: z.string().trim().min(1, "Please paste your access code.").max(100) }));
  const studies = await listStudies(hash(code));
  if (studies.length === 0) throw new UserError(404, "No studies were found for this code. Please check it.");
  await setAccessCode(code);
  return Response.json({ ok: true });
});
