import { getToolName, isToolUIPart, type UIMessage } from "ai";
import type { TKeywordAnswer } from "./keywordAnswer";
import { isBrowserTool, isToolName, isToolOutput, type TToolName, type TToolOutput } from "./toolOutputs";

// Tool inputs are written by the model, so they stay unknown until they are checked.
export type TAssistantMessage = UIMessage<
  unknown,
  { keyword: TKeywordAnswer },
  { [T in TToolName]: { input: unknown; output: TToolOutput<T> } }
>;
type TPart = TAssistantMessage["parts"][number];

// The server's limits (assistant.limits.ts), with some room to spare on the size.
const MAX_MESSAGES = 30;
const MAX_SIZE = 120_000;
const MAX_STEPS = 12;

const isFinishedTool = (part: TPart) =>
  isToolUIPart(part) &&
  part.type !== "dynamic-tool" &&
  isToolName(getToolName(part)) &&
  (part.state === "output-available" || part.state === "output-error");

const isSendable = (part: TPart) =>
  part.type === "step-start" || (part.type === "text" && part.text.trim() !== "") || isFinishedTool(part);

/** True once the reply shows something: text, or a tool at work. */
export const hasReply = (message: TAssistantMessage | undefined) =>
  message?.role === "assistant" &&
  message.parts.some((part) => (part.type === "text" && part.text.trim() !== "") || isToolUIPart(part));

/**
 * The part of the conversation the model gets: text and finished tool calls of the latest
 * messages, starting at a shopper message. Keyword answers never came from the model, so
 * they are left out.
 */
export const toHistory = (messages: TAssistantMessage[]) => {
  const all = messages
    .map(({ id, role, parts }) => ({ id, role, parts: parts.filter(isSendable) }))
    .filter(({ parts }) => parts.some((part) => part.type !== "step-start"));

  const startAtShopper = (from: number) => {
    const offset = all.slice(from).findIndex((message) => message.role === "user");
    return offset < 0 ? all.length : from + offset;
  };
  let start = startAtShopper(Math.max(0, all.length - MAX_MESSAGES));
  while (JSON.stringify(all.slice(start)).length > MAX_SIZE) {
    const next = startAtShopper(start + 1);
    if (next >= all.length) break;
    start = next;
  }
  return all.slice(start);
};

const lastStep = (message: TAssistantMessage) =>
  message.parts.slice(message.parts.map((part) => part.type).lastIndexOf("step-start") + 1);

/**
 * After the browser ran its tools, the model needs their results to go on. Only then:
 * tools that ran on the server were already answered in the same reply.
 */
export const shouldContinue = (messages: TAssistantMessage[]) => {
  const last = messages[messages.length - 1];
  if (last?.role !== "assistant") return false;
  if (last.parts.filter((part) => part.type === "step-start").length > MAX_STEPS) return false;
  const tools = lastStep(last).filter(isToolUIPart);
  return tools.some((part) => isBrowserTool(getToolName(part))) && tools.every(isFinishedTool);
};

/**
 * An interrupted reply, cut back to its last finished tool call, so that trying again goes
 * on from there and no tool runs twice. Null when no tool had finished.
 */
export const cutToLastTool = (message: TAssistantMessage): TAssistantMessage | null => {
  const at = message.parts.map(isFinishedTool).lastIndexOf(true);
  if (at < 0) return null;
  return {
    ...message,
    parts: message.parts.slice(0, at + 1).filter((part) => !isToolUIPart(part) || isFinishedTool(part)),
  };
};

/** What a screen reader hears once when a reply is complete. */
export const describeReply = (message: TAssistantMessage | undefined) => {
  if (message?.role !== "assistant") return "";
  return message.parts
    .map((part) => {
      if (part.type === "text") return part.text;
      if (part.type === "data-keyword") {
        const names = part.data.results?.products.map((product) => product.name) ?? [];
        return [part.data.text, ...names].join(", ");
      }
      if (
        part.type === "tool-searchProducts" &&
        part.state === "output-available" &&
        isToolOutput("searchProducts", part.output) &&
        "products" in part.output &&
        part.output.products.length > 0
      ) {
        return `Products shown: ${part.output.products.map((product) => product.name).join(", ")}.`;
      }
      return "";
    })
    .filter(Boolean)
    .join(" ");
};
