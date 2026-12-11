// Small helpers shared by all API routes.

import * as z from "zod";
import { AIError } from "./ai.ts";

// An error whose message is safe and useful to show to the person using the site.
export class UserError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function readBody<T>(request: Request, schema: z.ZodType<T>): Promise<T> {
  const body = await request.json().catch(() => null);
  if (body === null) throw new UserError(400, "Please check what you entered.");
  const result = schema.safeParse(body);
  if (!result.success) throw new UserError(400, result.error.issues[0].message);
  return result.data;
}

// Wraps a route so that every error becomes a clear JSON reply.
export function route<Context>(handler: (request: Request, context: Context) => Promise<Response>) {
  return async (request: Request, context: Context) => {
    try {
      return await handler(request, context);
    } catch (error) {
      if (error instanceof UserError) return Response.json({ error: error.message }, { status: error.status });
      if (error instanceof AIError) return Response.json({ error: error.message }, { status: 503 });
      console.error(error);
      return Response.json({ error: "Something went wrong on our side. Please try again." }, { status: 500 });
    }
  };
}
