// The only file that talks to Gemini.
//
// askAI() sends instructions plus some text, and gets back JSON that matches a
// Zod schema. Every caller therefore receives normal typed data, never loose text.

import { GoogleGenAI } from "@google/genai";
import * as z from "zod";
import { query } from "./db.ts";

export type AIProblem = "setup" | "limit" | "busy" | "failed";

const MESSAGES: Record<AIProblem, string> = {
  setup: "The AI is not connected yet. Add GEMINI_API_KEY to the server settings.",
  limit: "This site has used its AI allowance for today. Please try again tomorrow.",
  busy: "The AI is busy right now. Please try again in a minute.",
  failed: "The AI could not finish that. Please try again.",
};

export class AIError extends Error {
  problem: AIProblem;
  constructor(problem: AIProblem) {
    super(MESSAGES[problem]);
    this.problem = problem;
  }
}

// "fast" is used while a person is waiting in a chat. "smart" is used for reports.
const LEVELS = {
  fast: {
    models: () => process.env.GEMINI_FAST_MODELS || "gemini-3.5-flash-lite,gemini-3.1-flash-lite",
    thinking: "minimal",
    timeout: 12_000,
  },
  smart: {
    models: () => process.env.GEMINI_SMART_MODELS || "gemini-3.8-flash,gemini-3.5-flash-lite",
    thinking: "low",
    timeout: 45_000,
  },
} as const;

type Request<T> = {
  purpose: string; // a short label for the log, such as "interview"
  level: keyof typeof LEVELS;
  instructions: string;
  input: string;
  schema: z.ZodType<T>;
};

export async function askAI<T>({ purpose, level, instructions, input, schema }: Request<T>): Promise<T> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new AIError("setup");
  if (await dailyLimitReached()) throw new AIError("limit");

  const gemini = new GoogleGenAI({ apiKey });
  const { models, thinking, timeout } = LEVELS[level];
  let problem: AIProblem = "failed";

  // Try the first model. If it is out of quota, slow or broken, try the next one.
  for (const model of models().split(",").map((name) => name.trim())) {
    let tokens = { input: 0, output: 0 };
    try {
      const result = await gemini.interactions.create(
        {
          model,
          system_instruction: instructions,
          input,
          store: false, // ask Google not to keep this conversation for later retrieval
          generation_config: { thinking_level: thinking },
          response_format: { type: "text", mime_type: "application/json", schema: z.toJSONSchema(schema) },
        },
        { timeout, maxRetries: 0 },
      );
      tokens = { input: result.usage?.total_input_tokens ?? 0, output: result.usage?.total_output_tokens ?? 0 };

      // The model was asked for this shape, but it is still checked before use.
      const data = schema.parse(JSON.parse(result.output_text ?? ""));
      await logCall(purpose, model, true, tokens);
      return data;
    } catch (error) {
      const status = (error as { status?: number }).status;
      console.error(`AI call failed (${purpose}, ${model}, status ${status ?? "none"}):`, (error as Error).message);
      await logCall(purpose, model, false, tokens);
      problem = status === 429 || status === 503 ? "busy" : "failed";
    }
  }

  throw new AIError(problem);
}

async function dailyLimitReached() {
  const limit = Number(process.env.AI_DAILY_LIMIT) || 400;
  const [row] = await query<{ calls: number }>(
    "SELECT count(*)::int AS calls FROM ai_calls WHERE created_at > now() - interval '24 hours'",
  );
  return row.calls >= limit;
}

async function logCall(purpose: string, model: string, ok: boolean, tokens: { input: number; output: number }) {
  await query(
    "INSERT INTO ai_calls (purpose, model, ok, input_tokens, output_tokens) VALUES ($1, $2, $3, $4, $5)",
    [purpose, model, ok, tokens.input, tokens.output],
  );
}
