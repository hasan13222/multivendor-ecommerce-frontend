import type { UIMessageChunk } from "ai";
import { http, HttpResponse } from "msw";
import { api } from "./handlers";
import { server } from "./server";

export type TChatRequest = {
  messages: { id: string; role: string; parts: { type: string; text?: string; [key: string]: unknown }[] }[];
  context: { productId?: string; shopId?: string };
};
type TChunks = UIMessageChunk[];
type TReply = TChunks | Response | ((request: TChatRequest) => TChunks | Response | Promise<Response>);

let ids = 0;
const nextId = () => `id-${(ids += 1)}`;

/** One step of a streamed reply, as the server's streamText sends it. */
export const step = (...chunks: TChunks): TChunks => [{ type: "start-step" }, ...chunks, { type: "finish-step" }];

export const say = (...pieces: string[]): TChunks => {
  const id = nextId();
  return [
    { type: "text-start", id },
    ...pieces.map((delta) => ({ type: "text-delta" as const, id, delta })),
    { type: "text-end", id },
  ];
};

/** A tool call. With an output it ran on the server, without one the browser has to run it. */
export const call = (toolName: string, input: unknown, output?: unknown, toolCallId = nextId()): TChunks => [
  {
    type: "tool-input-available",
    toolCallId,
    toolName,
    input,
    providerMetadata: { google: { thoughtSignature: `signature-${toolCallId}` } },
  },
  ...(output === undefined ? [] : [{ type: "tool-output-available" as const, toolCallId, output }]),
];

const encode = (chunk: UIMessageChunk) => new TextEncoder().encode(`data: ${JSON.stringify(chunk)}\n\n`);
const headers = { "content-type": "text/event-stream", "x-vercel-ai-ui-message-stream": "v1" };

/** A reply whose chunks the test sends one by one. */
export const openStream = () => {
  let controller!: ReadableStreamDefaultController<Uint8Array>;
  const body = new ReadableStream<Uint8Array>({ start: (c) => void (controller = c) });
  return {
    response: new HttpResponse(body, { headers }),
    send: (...chunks: TChunks) => chunks.forEach((chunk) => controller.enqueue(encode(chunk))),
    close: () => controller.close(),
    fail: () => controller.error(new TypeError("network error")),
  };
};

/** Answers each chat request with the next reply, and records the requests. */
export const mockAgent = (...replies: TReply[]) => {
  const requests: TChatRequest[] = [];
  server.use(
    http.post(api("/assistant/chat"), async ({ request }) => {
      const body = (await request.json()) as TChatRequest;
      const reply = replies[requests.length];
      requests.push(body);
      if (!reply) throw new Error(`Unexpected chat request ${requests.length}`);
      const result = typeof reply === "function" ? await reply(body) : reply;
      if (!Array.isArray(result)) return result;
      const stream = openStream();
      // like the server: a continued reply keeps the message's id
      stream.send({ type: "start" }, ...result, { type: "finish" });
      stream.close();
      return stream.response;
    }),
  );
  return requests;
};
