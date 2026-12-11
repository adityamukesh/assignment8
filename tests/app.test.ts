// Runs whole flows: real SQL on an in-memory Postgres, real Google SDK, fake AI replies.

import assert from "node:assert/strict";
import { after, beforeEach, test } from "node:test";
import { startFakeGemini } from "./fake-gemini.ts";

delete process.env.DATABASE_URL;
process.env.PGLITE_DIR = "memory://";
process.env.GEMINI_API_KEY = "test-key";
process.env.GEMINI_FAST_MODELS = "fast-1,fast-2";
process.env.GEMINI_SMART_MODELS = "smart-1";
const gemini = await startFakeGemini();

const { query } = await import("../lib/db.ts");
const { answerQuestion, getInterview, getInterviewView, startInterview, withdrawInterview } = await import("../lib/interviews.ts");
const { createReport, createStudy, getLatestReport, getOwnStudy, getStudy, listInterviews, listStudies, updateStudy } =
  await import("../lib/studies.ts");
const { askInterviews } = await import("../lib/analyst.ts");
const { hash } = await import("../lib/secrets.ts");

const silent = console.error;
console.error = () => {}; // failures below are on purpose
after(() => {
  console.error = silent;
  gemini.stop();
});
beforeEach(async () => {
  gemini.reset();
  delete process.env.AI_DAILY_LIMIT;
  await query("DELETE FROM ai_calls");
  await query("DELETE FROM studies");
});

const guide = {
  title: "Breakfast in the mess",
  questions: [
    { text: "Subah ka routine kya hai?", purpose: "Routine" },
    { text: "Last time mess mein breakfast kab kiya?", purpose: "Habit" },
    { text: "Ek cheez badalni ho toh kya?", purpose: "Change" },
  ],
};
const vague = { clear: false, missing: "No reason given", follow_up: "Theek kyun nahi lagta?", move_on: "Okay. Next?" };
const clear = { clear: true, missing: "", follow_up: "", move_on: "Samajh gaya. Last time kab kiya?" };

async function openStudy(owner = "owner") {
  gemini.willReply({ json: guide });
  const id = await createStudy(owner, "Why do students skip breakfast?", "Hostel students", "Hinglish");
  await updateStudy((await getStudy(id))!, { status: "open" });
  return (await getStudy(id))!;
}

async function finishedInterview(study: Awaited<ReturnType<typeof openStudy>>, answers: string[]) {
  const { id } = await startInterview(study, "");
  for (const answer of answers) {
    gemini.willReply({ json: clear });
    await answerQuestion(study, id, answer);
  }
  return id;
}

test("a study belongs to its owner only", async () => {
  const study = await openStudy("asha");
  assert.equal(study.questions.length, 3);
  assert.ok(await getOwnStudy(study.id, "asha"));
  assert.equal(await getOwnStudy(study.id, "ravi"), null);
  assert.equal(await getOwnStudy(study.id, null), null);
  assert.equal((await listStudies("asha")).length, 1);
  assert.equal((await listStudies("ravi")).length, 0);
});

test("questions are locked once the study is open", async () => {
  const study = await openStudy();
  await assert.rejects(updateStudy(study, { questions: [] }), /cannot be changed/);
});

test("a vague answer gets at most two follow-ups, then the interview moves on", async () => {
  const study = await openStudy();
  const { id } = await startInterview(study, "Meera");
  gemini.willReply({ json: vague }, { json: vague }, { json: vague });
  for (const answer of ["theek hai", "pata nahi", "bas aise hi"]) await answerQuestion(study, id, answer);

  const { lines, questionIndex } = await getInterviewView(id);
  assert.deepEqual(
    lines.map((line) => line.kind),
    ["question", "answer", "follow_up", "answer", "follow_up", "answer", "question"],
  );
  assert.equal(questionIndex, 1);
});

test("the interview finishes after the last question", async () => {
  const study = await openStudy();
  const id = await finishedInterview(study, ["ek", "do", "teen"]);
  const view = await getInterviewView(id);
  assert.equal(view.status, "done");
  assert.equal(view.lines.at(-1)!.kind, "closing");
  await assert.rejects(answerQuestion(study, id, "more"), /still being read/);
});

test("the AI's notes are never sent to the person", async () => {
  const study = await openStudy();
  const { id } = await startInterview(study, "");
  gemini.willReply({ json: vague });
  await answerQuestion(study, id, "theek hai");
  assert.ok(!JSON.stringify(await getInterviewView(id)).includes("No reason given"));
  assert.ok(JSON.stringify(await listInterviews(study.id)).includes("No reason given"));
});

test("skipping moves on without calling the AI", async () => {
  const study = await openStudy();
  const { id } = await startInterview(study, "");
  gemini.reset();
  await answerQuestion(study, id, null);
  assert.equal(gemini.requests.length, 0);
  assert.equal((await getInterviewView(id)).lines.at(-1)!.content, guide.questions[1].text);
});

test("uses the backup model when the first one is out of quota", async () => {
  const study = await openStudy();
  const { id } = await startInterview(study, "");
  gemini.reset();
  gemini.willReply({ status: 429 }, { json: vague });
  await answerQuestion(study, id, "theek hai");
  assert.deepEqual(gemini.requests.map((request) => request.model), ["fast-1", "fast-2"]);
  assert.equal(gemini.requests[0].store, false);
  assert.equal((await getInterviewView(id)).lines.at(-1)!.kind, "follow_up");
});

test("the interview carries on when the AI is down or replies with rubbish", async () => {
  const study = await openStudy();
  const { id } = await startInterview(study, "");
  gemini.willReply({ status: 500 }, { text: "this is not JSON" });
  await answerQuestion(study, id, "theek hai");
  assert.equal((await getInterviewView(id)).lines.at(-1)!.content, guide.questions[1].text);
});

test("the daily limit stops AI calls but not interviews", async () => {
  const study = await openStudy();
  const { id } = await startInterview(study, "");
  process.env.AI_DAILY_LIMIT = "1";
  gemini.reset();
  await answerQuestion(study, id, "theek hai");
  assert.equal(gemini.requests.length, 0);
  assert.equal((await getInterviewView(id)).lines.at(-1)!.kind, "question");
  await assert.rejects(createStudy("new", "Another goal here", "", "English"), /allowance for today/);
});

test("a double tap saves one answer", async () => {
  const study = await openStudy();
  const { id } = await startInterview(study, "");
  gemini.willReply({ json: clear }, { json: clear });
  const results = await Promise.allSettled([answerQuestion(study, id, "one"), answerQuestion(study, id, "one")]);
  assert.deepEqual(results.map((result) => result.status).sort(), ["fulfilled", "rejected"]);
  assert.equal((await getInterviewView(id)).lines.filter((line) => line.role === "person").length, 1);
});

test("an answer saved before a crash is not asked for again", async () => {
  const study = await openStudy();
  const { id } = await startInterview(study, "");
  await query("INSERT INTO messages (interview_id, role, kind, question_index, content) VALUES ($1, 'person', 'answer', 0, 'saved')", [id]);
  gemini.willReply({ json: clear });
  await answerQuestion(study, id, "typed again");
  const people = (await getInterviewView(id)).lines.filter((line) => line.role === "person");
  assert.deepEqual(people.map((line) => line.content), ["saved"]);
});

test("a closed or full study takes no new interviews", async () => {
  const study = await openStudy();
  await startInterview({ ...study, max_interviews: 1 }, "");
  await assert.rejects(startInterview({ ...study, max_interviews: 1 }, ""), /all the interviews it needs/);
  await assert.rejects(startInterview({ ...study, status: "closed" }, ""), /not taking answers/);
});

test("the report keeps real quotes and counts people itself", async () => {
  const study = await openStudy();
  await finishedInterview(study, ["Line lambi hoti hai", "Kal", "Counter badhao"]);
  await assert.rejects(createReport(study), /at least 2 interviews/);
  await finishedInterview(study, ["Main late uthta hoon", "Line dekh ke wapas aa gaya", "Timing"]);

  gemini.reset();
  gemini.willReply({
    json: {
      summary: "The queue is the problem.",
      themes: [
        {
          title: "The queue is too long",
          explanation: "It clashes with class.",
          quotes: [
            { ref: "A1", text: "Line lambi hoti hai" },
            { ref: "A5", text: "line dekh ke wapas aa gaya" },
            { ref: "A4", text: "The queue takes forever" },
          ],
        },
        { title: "Made up", explanation: "", quotes: [{ ref: "A2", text: "Nobody said this" }] },
      ],
      next_steps: ["Open a second counter"],
    },
  });
  await createReport(study);
  const { report } = (await getLatestReport(study.id))!;
  assert.equal(report.themes.length, 1);
  assert.equal(report.themes[0].people, 2);
  assert.equal(report.quotesChecked, 4);
  assert.equal(report.quotesRemoved, 2);
  assert.deepEqual(report.newThemesPerInterview, [1, 0]);
  assert.match(gemini.requests[0].input, /A1: Line lambi hoti hai/);
});

test("an answer without a real quote is marked as not found", async () => {
  const study = await openStudy();
  await finishedInterview(study, ["Line lambi hoti hai", "Kal", "Counter"]);
  const transcripts = await listInterviews(study.id);
  gemini.willReply({ json: { found: true, answer: "They love it.", quotes: [{ ref: "A1", text: "I love the food" }] } });
  assert.equal((await askInterviews(study, transcripts, "Do they like it?")).found, false);
});

test("withdrawing deletes the answers and any report that may quote them", async () => {
  const study = await openStudy();
  const { id, secret } = await startInterview(study, "");
  await query("INSERT INTO reports (study_id, interview_count, content) VALUES ($1, 1, '{}')", [study.id]);
  assert.equal(await getInterview(id, hash("wrong secret")), null);
  await withdrawInterview((await getInterview(id, hash(secret)))!);
  assert.equal((await listInterviews(study.id)).length, 0);
  assert.equal(await getLatestReport(study.id), null);
});
