-- Safe to run more than once.

-- A study is one research question with its list of interview questions.
CREATE TABLE IF NOT EXISTS studies (
  id             text PRIMARY KEY,
  owner_hash     text NOT NULL,              -- SHA-256 of the owner's secret access code
  title          text NOT NULL,
  goal           text NOT NULL,
  audience       text NOT NULL DEFAULT '',
  language       text NOT NULL DEFAULT 'Hinglish',
  questions      jsonb NOT NULL,             -- [{ "text": "...", "purpose": "..." }]
  status         text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'open', 'closed')),
  max_interviews int  NOT NULL DEFAULT 30,
  report_public  boolean NOT NULL DEFAULT false,
  is_sample      boolean NOT NULL DEFAULT false,
  created_at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS studies_owner ON studies (owner_hash, created_at DESC);

-- One person answering one study.
CREATE TABLE IF NOT EXISTS interviews (
  id              text PRIMARY KEY,
  study_id        text NOT NULL REFERENCES studies (id) ON DELETE CASCADE,
  token_hash      text NOT NULL,             -- proves that a browser owns this interview
  name            text NOT NULL DEFAULT '',
  status          text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'done')),
  question_index  int  NOT NULL DEFAULT 0,
  follow_ups_used int  NOT NULL DEFAULT 0,   -- follow-ups asked on the current question
  locked_until    timestamptz,               -- stops a double tap from sending two answers
  started_at      timestamptz NOT NULL DEFAULT now(),
  finished_at     timestamptz
);
CREATE INDEX IF NOT EXISTS interviews_study ON interviews (study_id, started_at);

-- Every line of every interview.
CREATE TABLE IF NOT EXISTS messages (
  id             int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  interview_id   text NOT NULL REFERENCES interviews (id) ON DELETE CASCADE,
  role           text NOT NULL CHECK (role IN ('ai', 'person')),
  kind           text NOT NULL CHECK (kind IN ('question', 'follow_up', 'closing', 'answer', 'skip')),
  question_index int  NOT NULL,
  content        text NOT NULL,
  reason         text NOT NULL DEFAULT '',   -- why the AI asked this follow-up
  created_at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS messages_interview ON messages (interview_id, id);

-- Saved results of the analysis. The newest one is shown.
CREATE TABLE IF NOT EXISTS reports (
  id              int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  study_id        text NOT NULL REFERENCES studies (id) ON DELETE CASCADE,
  interview_count int  NOT NULL,
  content         jsonb NOT NULL,
  created_at      timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS reports_study ON reports (study_id, id DESC);

-- A log of AI calls, used for the daily limit.
CREATE TABLE IF NOT EXISTS ai_calls (
  id            int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  purpose       text NOT NULL,
  model         text NOT NULL,
  ok            boolean NOT NULL,
  input_tokens  int NOT NULL DEFAULT 0,
  output_tokens int NOT NULL DEFAULT 0,
  created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ai_calls_time ON ai_calls (created_at);
