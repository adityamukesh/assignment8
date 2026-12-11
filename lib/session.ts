// Who is making this request? Two cookies answer that. Neither can be read by
// JavaScript in the page (httpOnly), and other websites cannot use them to
// send requests on someone's behalf (sameSite).
//
//   kyun_owner            the researcher's secret access code
//   kyun_interview_<id>   "<interview id>.<secret>" for the person answering study <id>

import { cookies } from "next/headers";
import { hash, newSecret } from "./secrets.ts";

const OWNER = "kyun_owner";
const DAY = 24 * 60 * 60;

const options = (days: number) => ({
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: days * DAY,
});

export async function getAccessCode() {
  return (await cookies()).get(OWNER)?.value ?? null;
}

export async function getOwnerHash() {
  const code = await getAccessCode();
  return code ? hash(code) : null;
}

// Used when someone creates their first study.
export async function getOrCreateOwnerHash() {
  const code = (await getAccessCode()) ?? newSecret();
  await setAccessCode(code);
  return hash(code);
}

export async function setAccessCode(code: string) {
  (await cookies()).set(OWNER, code, options(365));
}

export async function getInterviewSession(studyId: string) {
  const value = (await cookies()).get(`kyun_interview_${studyId}`)?.value ?? "";
  const [id, secret] = value.split(".");
  return id && secret ? { id, tokenHash: hash(secret) } : null;
}

export async function setInterviewSession(studyId: string, interviewId: string, secret: string) {
  (await cookies()).set(`kyun_interview_${studyId}`, `${interviewId}.${secret}`, options(7));
}

export async function clearInterviewSession(studyId: string) {
  (await cookies()).delete(`kyun_interview_${studyId}`);
}
