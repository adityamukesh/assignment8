// Everything the researcher can do with studies and reports.

import { findThemes, type Transcript } from "./analyst.ts";
import { query } from "./db.ts";
import { draftGuide } from "./guide.ts";
import { UserError } from "./http.ts";
import { newId } from "./secrets.ts";
import type { Interview, Language, Message, Question, Report, Study } from "./types.ts";

const STUDIES_PER_DAY = 10;
export const MIN_INTERVIEWS = 2; // a theme needs at least two people to compare

export async function createStudy(ownerHash: string, goal: string, audience: string, language: Language) {
  const [today] = await query<{ studies: number }>(
    "SELECT count(*)::int AS studies FROM studies WHERE owner_hash = $1 AND created_at > now() - interval '1 day'",
    [ownerHash],
  );
  if (today.studies >= STUDIES_PER_DAY) {
    throw new UserError(429, `You can create ${STUDIES_PER_DAY} studies a day. Please come back tomorrow.`);
  }

  const guide = await draftGuide(goal, audience, language);
  const id = newId();
  await query(
    `INSERT INTO studies (id, owner_hash, title, goal, audience, language, questions)
     VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)`,
    [id, ownerHash, guide.title, goal, audience, language, JSON.stringify(guide.questions)],
  );
  return id;
}

export async function getStudy(id: string): Promise<Study | null> {
  const [study] = await query<Study>("SELECT * FROM studies WHERE id = $1", [id]);
  return study ?? null;
}

// Returns the study only if this owner created it.
export async function getOwnStudy(id: string, ownerHash: string | null): Promise<Study | null> {
  if (!ownerHash) return null;
  const [study] = await query<Study>("SELECT * FROM studies WHERE id = $1 AND owner_hash = $2", [id, ownerHash]);
  return study ?? null;
}

export type StudyRow = Pick<Study, "id" | "title" | "status" | "created_at"> & { finished: number };

export async function listStudies(ownerHash: string | null): Promise<StudyRow[]> {
  if (!ownerHash) return [];
  return query<StudyRow>(
    `SELECT s.id, s.title, s.status, s.created_at,
            count(i.id) FILTER (WHERE i.status = 'done')::int AS finished
     FROM studies s LEFT JOIN interviews i ON i.study_id = s.id
     WHERE s.owner_hash = $1
     GROUP BY s.id
     ORDER BY s.created_at DESC`,
    [ownerHash],
  );
}

export type StudyChanges = {
  title?: string;
  questions?: Question[];
  status?: "open" | "closed";
  report_public?: boolean;
};

export async function updateStudy(study: Study, changes: StudyChanges) {
  // Changing a question after people have answered it would mix up the results.
  if (changes.questions && study.status !== "draft") {
    throw new UserError(409, "Questions cannot be changed once the study is open.");
  }
  await query(
    "UPDATE studies SET title = $2, questions = $3::jsonb, status = $4, report_public = $5 WHERE id = $1",
    [
      study.id,
      changes.title ?? study.title,
      JSON.stringify(changes.questions ?? study.questions),
      changes.status ?? study.status,
      changes.report_public ?? study.report_public,
    ],
  );
}

export async function deleteStudy(id: string) {
  await query("DELETE FROM studies WHERE id = $1", [id]); // interviews, messages and reports go with it
}

export type InterviewWithMessages = Interview & { messages: Message[] };

export async function listInterviews(studyId: string): Promise<InterviewWithMessages[]> {
  const interviews = await query<Interview>(
    `SELECT id, study_id, name, status, question_index, follow_ups_used, started_at, finished_at
     FROM interviews WHERE study_id = $1 ORDER BY finished_at NULLS LAST, started_at, id`,
    [studyId],
  );
  const messages = await query<Message>(
    `SELECT m.* FROM messages m JOIN interviews i ON i.id = m.interview_id
     WHERE i.study_id = $1 ORDER BY m.id`,
    [studyId],
  );
  return interviews.map((interview) => ({
    ...interview,
    messages: messages.filter((message) => message.interview_id === interview.id),
  }));
}

// The AI reads finished interviews only. They are numbered by finishing time, so
// "Person 3" in an old report is still Person 3 after more people finish.
export async function getTranscripts(studyId: string): Promise<Transcript[]> {
  const finished = (await listInterviews(studyId)).filter((interview) => interview.status === "done");
  if (finished.length < MIN_INTERVIEWS) {
    throw new UserError(409, `Finish at least ${MIN_INTERVIEWS} interviews first, so there is something to compare.`);
  }
  return finished;
}

export async function createReport(study: Study): Promise<Report> {
  const report = await findThemes(study, await getTranscripts(study.id));
  await query("INSERT INTO reports (study_id, interview_count, content) VALUES ($1, $2, $3::jsonb)", [
    study.id,
    report.interviewCount,
    JSON.stringify(report),
  ]);
  return report;
}

export async function getLatestReport(studyId: string): Promise<{ report: Report; createdAt: Date } | null> {
  const [row] = await query<{ content: Report; created_at: Date }>(
    "SELECT content, created_at FROM reports WHERE study_id = $1 ORDER BY id DESC LIMIT 1",
    [studyId],
  );
  return row ? { report: row.content, createdAt: row.created_at } : null;
}
