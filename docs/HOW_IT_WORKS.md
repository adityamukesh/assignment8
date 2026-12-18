# How AskWhy works

This follows one study from start to finish and names the file that does each job.

## The map

```
app/                    pages and API routes
  page.tsx              home page
  studies/              the researcher's pages
  i/[id]/               the interview (what people open on their phone)
  r/[id]/               the public report
  api/                  the backend
components/             pieces of the pages
lib/                    the logic
  ai.ts                 the only file that calls Gemini
  guide.ts              AI: goal -> questions
  interviewer.ts        AI: should we ask "why?" again
  analyst.ts            AI: themes, and "ask your interviews"
  quotes.ts             checks quotes and counts people (no AI)
  studies.ts            database work for the researcher
  interviews.ts         database work for the person answering
  session.ts            cookies: who is making this request
  db.ts                 connects to Postgres
db/schema.sql           the five tables
tests/                  tests with a fake Gemini server
```

## 1. Creating a study

The form on the home page sends the goal to `POST /api/studies`. The route checks the input with Zod, then `guide.ts` asks Gemini for a title and five questions. They are saved as a **draft**. The researcher edits them and opens the study, and from then on the questions are locked, because answers to different questions could not be compared.

## 2. Who is who, without passwords

The first time someone creates a study, the server makes a long random code and stores it in a cookie. The database only keeps a SHA-256 hash of it. Later requests hash the cookie again and compare. The researcher can copy the code to open the same studies on another device.

People who answer get a separate random code for their own interview. That is how they can refresh the page, or delete their answers, without an account.

## 3. The interview

Each answer goes to `answerQuestion()` in `interviews.ts`:

1. **Lock the interview.** One `UPDATE` sets `locked_until`. If a person taps Send twice, the second request finds the lock and stops.
2. **Save the answer** before calling the AI, so it is never lost.
3. **Ask Gemini** whether the answer is clear. It replies with four fields: `clear`, `missing`, `follow_up` and `move_on`.
4. **Decide the next step.** `nextStep()` in `interviewer.ts` uses fixed rules: ask the follow-up only if the answer was unclear and fewer than two follow-ups were asked. Otherwise go to the next question, or finish.
5. **Save the reply, the new position and the unlock together** in one SQL statement.

If Gemini fails, step 3 returns `null` and step 4 uses the next written question. The interview never stops because of the AI.

## 4. The report

`findThemes()` in `analyst.ts` writes all finished interviews as text and gives every answer a label:

```
Person 1
Q: Last time mess mein breakfast kab kiya tha?
A2: Pichhle hafte, par line mein 20 minute lag gaye
```

Gemini returns themes, and each quote must name its label. Then `quotes.ts` does the part that should not be left to an AI:

- **Check.** Is this text really inside answer A2? Capitals, extra spaces and curly quote marks are ignored; everything else must match.
- **Remove** quotes that are not there, and themes left with no quote.
- **Count** the different people behind each theme.
- **Find the first person** who raised each theme. If the last three or more people added nothing new, the report says you may have heard enough. Researchers call this *saturation*.

## 5. Calling Gemini

`askAI()` in `ai.ts` is the only door to the AI. It:

1. stops if the key is missing or the 24-hour limit is reached,
2. sends the instructions, the input and a JSON schema,
3. checks the reply with the same schema,
4. tries the backup model if anything goes wrong,
5. logs the model and token count in `ai_calls`.

The quick model is used in the chat, where a person is waiting. The stronger one is used for reports.

## The database

| Table | One row is |
|---|---|
| `studies` | a research goal with its questions |
| `interviews` | one person, and where they are in the interview |
| `messages` | one line of one interview |
| `reports` | one saved analysis |
| `ai_calls` | one call to Gemini |

Deleting a study also deletes its interviews, messages and reports (`ON DELETE CASCADE`). If a person deletes their answers, reports of that study are deleted too, because they may quote them.

## Why these choices

- **No vector database.** A study has at most 30 interviews, and all of them fit in one request. Searching for "relevant" pieces first would add work and could hide answers from the AI.
- **PGlite on your computer.** It is real Postgres running inside Node, so the same SQL works locally and in production, with nothing to install.
- **A fake Gemini server in the tests.** The tests run the real Google SDK and the real app code. Only the reply is made up, which makes it easy to test bad cases such as invented quotes, errors and broken JSON.
