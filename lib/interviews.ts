// Everything the person being interviewed can do.

import { AIError } from "./ai.ts";
import { query } from "./db.ts";
import { UserError } from "./http.ts";
import { nextStep, readAnswer, type Turn } from "./interviewer.ts";
import { hash, newId, newSecret } from "./secrets.ts";
import type { Interview, Message, Study } from "./types.ts";

export async function getInterview(id: string, tokenHash: string): Promise<Interview | null> {
  const [interview] = await query<Interview>("SELECT * FROM interviews WHERE id = $1 AND token_hash = $2", [
    id,
    tokenHash,
  ]);
  return interview ?? null;
}

export async function getMessages(interviewId: string): Promise<Message[]> {
  return query<Message>("SELECT * FROM messages WHERE interview_id = $1 ORDER BY id", [interviewId]);
}

export async function startInterview(study: Study, name: string) {
  if (study.status !== "open") throw new UserError(409, "This study is not taking answers right now.");

  const id = newId();
  const secret = newSecret();

  // One statement creates the interview only if the study still has room,
  // and adds the first question. Interviews abandoned for a day stop taking up a place.
  const created = await query(
    `WITH new_interview AS (
       INSERT INTO interviews (id, study_id, token_hash, name)
       SELECT $1, $2, $3, $4
       WHERE (SELECT count(*) FROM interviews
              WHERE study_id = $2 AND (status = 'done' OR started_at > now() - interval '1 day')) < $5
       RETURNING id
     )
     INSERT INTO messages (interview_id, role, kind, question_index, content)
     SELECT id, 'ai', 'question', 0, $6 FROM new_interview
     RETURNING id`,
    [id, study.id, hash(secret), name, study.max_interviews, study.questions[0].text],
  );
  if (created.length === 0) throw new UserError(409, "This study already has all the interviews it needs. Thank you!");
  return { id, secret };
}

export async function answerQuestion(study: Study, interviewId: string, answer: string | null) {
  // Take the lock. If another request holds it, this one stops here.
  // It frees itself after 60 seconds in case the server stops half way.
  const [interview] = await query<Interview>(
    `UPDATE interviews SET locked_until = now() + interval '60 seconds'
     WHERE id = $1 AND status = 'active' AND (locked_until IS NULL OR locked_until < now())
     RETURNING *`,
    [interviewId],
  );
  if (!interview) throw new UserError(409, "Your last answer is still being read. Please wait a moment.");

  try {
    let messages = await getMessages(interviewId);

    // Normally the last line is our question. If it is the person's answer, an earlier
    // request saved it and then failed, so only the reply is missing.
    if (messages.at(-1)?.role === "ai") {
      await query(
        "INSERT INTO messages (interview_id, role, kind, question_index, content) VALUES ($1, 'person', $2, $3, $4)",
        [interviewId, answer === null ? "skip" : "answer", interview.question_index, answer ?? ""],
      );
      messages = await getMessages(interviewId);
    }

    const skipped = messages.at(-1)?.kind === "skip";
    const turn = skipped ? null : await readAnswerOrNull(study, interview.question_index, messages);
    const step = nextStep(
      study,
      { questionIndex: interview.question_index, followUpsUsed: interview.follow_ups_used },
      turn,
    );

    // Save the reply and the new position together, and release the lock.
    await query(
      `WITH reply AS (
         INSERT INTO messages (interview_id, role, kind, question_index, content, reason)
         VALUES ($1, 'ai', $2, $3, $4, $5)
       )
       UPDATE interviews
       SET question_index = $3, follow_ups_used = $6, locked_until = NULL,
           status = CASE WHEN $2 = 'closing' THEN 'done' ELSE 'active' END,
           finished_at = CASE WHEN $2 = 'closing' THEN now() END
       WHERE id = $1`,
      [interviewId, step.kind, step.questionIndex, step.content, step.reason, step.followUpsUsed],
    );
  } catch (error) {
    await query("UPDATE interviews SET locked_until = NULL WHERE id = $1", [interviewId]);
    throw error;
  }
}

// If the AI is down or out of quota the interview carries on with the written questions.
async function readAnswerOrNull(study: Study, questionIndex: number, messages: Message[]): Promise<Turn | null> {
  try {
    return await readAnswer(study, questionIndex, messages);
  } catch (error) {
    if (error instanceof AIError) return null;
    throw error;
  }
}

// Deletes the person's answers, and any report that may quote them.
export async function withdrawInterview(interview: Interview) {
  await query(
    `WITH gone AS (DELETE FROM interviews WHERE id = $1)
     DELETE FROM reports WHERE study_id = $2`,
    [interview.id, interview.study_id],
  );
}

// What the person's own screen may see. The AI's notes for the researcher
// (the "reason" field) are left out.
export type InterviewView = {
  status: Interview["status"];
  questionIndex: number;
  lines: Pick<Message, "id" | "role" | "kind" | "content">[];
};

export async function getInterviewView(id: string): Promise<InterviewView> {
  const [interview] = await query<Interview>("SELECT * FROM interviews WHERE id = $1", [id]);
  const messages = await getMessages(id);
  return {
    status: interview.status,
    questionIndex: interview.question_index,
    lines: messages.map(({ id, role, kind, content }) => ({ id, role, kind, content })),
  };
}
