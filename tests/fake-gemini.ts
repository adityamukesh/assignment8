// A tiny web server that answers like the Gemini API.
// The tests point the real Google SDK at it, so they run the app's real AI code
// without a key, without the internet and without using up any quota.

import { createServer } from "node:http";
import type { AddressInfo } from "node:net";

export type FakeRequest = { model: string; input: string; system_instruction: string; store: boolean };
type Reply = { json: unknown } | { text: string } | { status: number };

export async function startFakeGemini() {
  const requests: FakeRequest[] = [];
  const replies: Reply[] = [];

  const server = createServer(async (request, response) => {
    let body = "";
    for await (const chunk of request) body += chunk;
    requests.push(JSON.parse(body));

    const reply = replies.shift() ?? { status: 500 };
    response.setHeader("Content-Type", "application/json");
    if ("status" in reply) {
      response.statusCode = reply.status;
      response.end(JSON.stringify({ error: { code: reply.status, message: "fake error" } }));
      return;
    }
    const text = "json" in reply ? JSON.stringify(reply.json) : reply.text;
    response.end(
      JSON.stringify({
        id: "fake",
        status: "completed",
        steps: [{ type: "model_output", content: [{ type: "text", text }] }],
        usage: { total_input_tokens: 100, total_output_tokens: 20 },
      }),
    );
  });

  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  process.env.GOOGLE_GEMINI_BASE_URL = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

  return {
    requests,
    // Queue what the AI will say next. Replies are used in order.
    willReply: (...next: Reply[]) => void replies.push(...next),
    reset() {
      requests.length = 0;
      replies.length = 0;
    },
    stop: () => void (server.close(), server.closeAllConnections()),
  };
}
