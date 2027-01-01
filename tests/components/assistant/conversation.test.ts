import { describe, expect, it } from "vitest";
import {
  cutToLastTool,
  shouldContinue,
  toHistory,
  type TAssistantMessage,
} from "../../../src/components/assistant/conversation";

type TPart = TAssistantMessage["parts"][number];
const user = (id: string, text = "hi"): TAssistantMessage => ({ id, role: "user", parts: [{ type: "text", text }] });
const reply = (id: string, ...parts: TPart[]): TAssistantMessage => ({ id, role: "assistant", parts });
const text = (value: string): TPart => ({ type: "text", text: value });
const start: TPart = { type: "step-start" };
const openCart = (toolCallId: string): TPart => ({ type: "tool-getCart", toolCallId, state: "input-available", input: {} });
const readCart = (toolCallId: string): TPart => ({
  type: "tool-getCart",
  toolCallId,
  state: "output-available",
  input: {},
  output: { items: [] },
});
const searched: TPart = {
  type: "tool-searchProducts",
  toolCallId: "s",
  state: "output-available",
  input: {},
  output: { products: [], total: 0, filters: {} },
};

describe("toHistory", () => {
  it("keeps text and finished tools, and drops what the server would refuse", () => {
    const history = toHistory([
      user("1"),
      reply("2", start, { type: "reasoning", text: "hm" }, openCart("a"), readCart("b"), text("Done")),
      user("3"),
      reply("4", { type: "data-keyword", data: { text: "keyword answer" } }),
      user("5"),
      reply("6", start),
    ]);
    expect(history.map(({ id }) => id)).toEqual(["1", "2", "3", "5"]);
    expect(history[1].parts.map(({ type }) => type)).toEqual(["step-start", "tool-getCart", "text"]);
  });

  it("sends at most 30 messages, starting with the shopper", () => {
    const long = Array.from({ length: 41 }, (_, i) => (i % 2 ? reply(`${i}`, text("ok")) : user(`${i}`)));
    const history = toHistory(long);
    expect(history.length).toBeLessThanOrEqual(30);
    expect(history[0].role).toBe("user");
    expect(history[history.length - 1].id).toBe("40");
  });

  it("drops the oldest turns when the conversation is too large", () => {
    const large = Array.from({ length: 20 }, (_, i) =>
      i % 2 ? reply(`${i}`, text("x".repeat(19_000))) : user(`${i}`),
    );
    const history = toHistory([...large, user("last")]);
    expect(JSON.stringify(history).length).toBeLessThan(150_000);
    expect(history[0].role).toBe("user");
    expect(history[history.length - 1].id).toBe("last");
  });
});

describe("shouldContinue", () => {
  it("goes on once every browser tool of the last step has its result", () => {
    expect(shouldContinue([user("1"), reply("2", start, readCart("a"))])).toBe(true);
    expect(shouldContinue([user("1"), reply("2", start, readCart("a"), openCart("b"))])).toBe(false);
  });

  it("does not go on after server tools, or once the reply has been written", () => {
    expect(shouldContinue([user("1"), reply("2", start, searched)])).toBe(false);
    expect(shouldContinue([user("1"), reply("2", start, readCart("a"), start, text("Empty."))])).toBe(false);
    expect(shouldContinue([user("1")])).toBe(false);
  });

  it("gives up after too many steps", () => {
    const steps = Array.from({ length: 13 }, (_, i) => [start, readCart(`${i}`)]).flat();
    expect(shouldContinue([user("1"), reply("2", ...steps)])).toBe(false);
  });
});

it("cutToLastTool keeps finished tools and drops the unfinished rest", () => {
  const cut = cutToLastTool(reply("1", start, readCart("a"), start, text("Your ca")));
  expect(cut?.parts).toEqual([start, readCart("a")]);
  expect(cutToLastTool(reply("1", start, text("Your ca")))).toBeNull();
});
