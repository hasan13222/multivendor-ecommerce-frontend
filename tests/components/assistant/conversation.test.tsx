import { act, screen, waitFor, within } from "@testing-library/react";
import { HttpResponse } from "msw";
import { http } from "msw";
import { afterEach, describe, expect, it } from "vitest";
import { resetAssistant } from "../../../src/redux/features/assistant/assistantSlice";
import { call, mockAgent, openStream, say, step } from "../../mocks/agent";
import { api } from "../../mocks/handlers";
import { server } from "../../mocks/server";
import { LOTION, mockShop, openChat } from "./helpers";

afterEach(() => sessionStorage.clear());

const log = () => screen.getByRole("log", { hidden: true });
const announced = () => screen.getByRole("status").textContent;

describe("a streamed reply", () => {
  it("grows as it arrives, and is announced once when it is complete", async () => {
    const stream = openStream();
    mockAgent(() => stream.response);
    const { ask } = await openChat();
    await ask("hello");

    stream.send({ type: "start" }, { type: "start-step" }, { type: "text-start", id: "t" });
    stream.send({ type: "text-delta", id: "t", delta: "Hello" });
    expect(await within(log()).findByText("Hello")).toBeInTheDocument();
    expect(announced()).toBe("");
    expect(log()).toHaveAttribute("aria-live", "off");

    stream.send({ type: "text-delta", id: "t", delta: " there" }, { type: "text-end", id: "t" });
    stream.send({ type: "finish-step" }, { type: "finish" });
    stream.close();
    expect(await within(log()).findByText("Hello there")).toBeInTheDocument();
    await waitFor(() => expect(announced()).toBe("Hello there"));
  });

  it("shows markup as text", async () => {
    mockAgent(step(...say("<img src=x onerror=alert(1)> **bold** [a](https://evil.example)")));
    const { ask } = await openChat();
    await ask("hello");
    expect(await within(log()).findByText("<img src=x onerror=alert(1)> **bold** [a](https://evil.example)")).toBeInTheDocument();
    expect(log().querySelector("img, a, strong")).toBeNull();
  });

  it("Stop ends it, keeps what was shown, and the chat can go on", async () => {
    const stream = openStream();
    const requests = mockAgent(() => stream.response, step(...say("Sure.")));
    const { ask, user } = await openChat();
    await ask("hello");
    stream.send({ type: "start" }, { type: "start-step" }, { type: "text-start", id: "t" });
    stream.send({ type: "text-delta", id: "t", delta: "I was say" });
    await within(log()).findByText("I was say");

    await user.click(screen.getByRole("button", { name: "Stop" }));
    expect(await screen.findByRole("button", { name: "Send" })).toBeInTheDocument();
    expect(within(log()).getByText("I was say")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Try again" })).not.toBeInTheDocument();

    await ask("go on");
    expect(await within(log()).findByText("Sure.")).toBeInTheDocument();
    expect(requests).toHaveLength(2);
  });

  it("can be tried again after an interruption", async () => {
    const stream = openStream();
    const requests = mockAgent(() => stream.response, step(...say("Here is all of it.")));
    const { ask, user } = await openChat();
    await ask("hello");
    stream.send({ type: "start" }, { type: "start-step" }, { type: "text-start", id: "t" });
    stream.send({ type: "text-delta", id: "t", delta: "Here is" });
    await within(log()).findByText("Here is");
    stream.fail();

    await user.click(await screen.findByRole("button", { name: "Try again" }));
    expect(await within(log()).findByText("Here is all of it.")).toBeInTheDocument();
    expect(within(log()).queryByText("Here is")).not.toBeInTheDocument();
    expect(requests[1].messages.map(({ role }) => role)).toEqual(["user"]);
  });

  it("shows the privacy notice before the first message", async () => {
    await openChat();
    expect(screen.getByText(/processed by an external AI service/)).toBeVisible();
  });
});

describe("the keyword fallback", () => {
  const brush = { id: "p1", name: "Bamboo Brush", images: ["/b.png"], price: 12, stock: 3 };
  const mockSearch = () =>
    server.use(http.get(api("/product"), () => HttpResponse.json({ success: true, data: [brush], meta: { total: 1 } })));

  it.each([
    ["503", () => HttpResponse.json({ message: "off" }, { status: 503 })],
    ["429", () => HttpResponse.json({ message: "slow down" }, { status: 429 })],
    ["a network error", () => HttpResponse.error()],
    ["an empty reply", () => {
      const stream = openStream();
      stream.send({ type: "start" }, { type: "start-step" }, { type: "finish-step" }, { type: "finish" });
      stream.close();
      return stream.response;
    }],
    ["a stream that fails before showing anything", () => {
      const stream = openStream();
      stream.send({ type: "start" }, { type: "error", errorText: "The assistant failed." });
      stream.close();
      return stream.response;
    }],
  ])("answers on %s, and is never sent to the model", async (name, reply) => {
    mockSearch();
    const requests = mockAgent(reply, step(...say("Back again.")));
    const { ask } = await openChat();
    await ask("brush");
    expect(await screen.findByRole("link", { name: "Bamboo Brush" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Try again" })).not.toBeInTheDocument();
    if (name === "429") expect(screen.getByRole("alert")).toHaveTextContent("Only simple product search is available for now.");
    else expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    await ask("thanks");
    expect(await within(log()).findByText("Back again.")).toBeInTheDocument();
    expect(requests[1].messages.map(({ role }) => role)).toEqual(["user", "user"]);
    expect(JSON.stringify(requests[1])).not.toContain("Bamboo Brush");
  });
});

describe("what is sent", () => {
  it("names the product or shop on screen", async () => {
    const requests = mockAgent(...Array.from({ length: 3 }, () => step(...say("Ok."))));
    const { ask, user } = await openChat({ route: `/products/${LOTION}` });
    await ask("is this any good");
    await waitFor(() => expect(requests).toHaveLength(1));
    await screen.findByRole("button", { name: "Send" });
    await user.click(screen.getByRole("link", { name: "go /products/shop/glow" }));
    await ask("and this shop");
    await waitFor(() => expect(requests).toHaveLength(2));
    await screen.findByRole("button", { name: "Send" });
    await user.click(screen.getByRole("link", { name: "go /products" }));
    await ask("and here");
    await waitFor(() => expect(requests).toHaveLength(3));
    expect(requests.map(({ context }) => context)).toEqual([{ productId: LOTION }, { shopId: "glow" }, {}]);
  });

  it("never includes a card number", async () => {
    const requests = mockAgent(step(...say("Ok.")));
    const { ask } = await openChat();
    await ask("pay with 4242 4242 4242 4242");
    expect(screen.getByRole("alert")).toHaveTextContent(/only on the checkout page/);
    expect(screen.queryByText(/4242/)).not.toBeInTheDocument();
    expect(screen.queryByDisplayValue(/4242/)).not.toBeInTheDocument();
    expect(requests).toHaveLength(0);

    await ask("lotion for 4242");
    await waitFor(() => expect(requests).toHaveLength(1));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("keeps the model's tool call signatures", async () => {
    mockShop();
    const requests = mockAgent(step(...call("getCart", {}, undefined, "cart-1")), step(...say("Empty.")));
    const { ask } = await openChat();
    await ask("my cart");
    await within(log()).findByText("Empty.");
    expect(requests[1].messages[1].parts).toContainEqual(
      expect.objectContaining({
        toolCallId: "cart-1",
        output: { items: [] },
        callProviderMetadata: { google: { thoughtSignature: "signature-cart-1" } },
      }),
    );
  });
});

describe("where it lives", () => {
  it("keeps the conversation across pages, and hides on checkout, sign-in and the dashboard", async () => {
    mockAgent(step(...say("Nice to meet you.")));
    const { ask, user } = await openChat();
    await ask("hello");
    await within(log()).findByText("Nice to meet you.");

    for (const page of ["/products", "/cart"]) {
      await user.click(screen.getByRole("link", { name: `go ${page}` }));
      expect(screen.getByRole("dialog", { name: "Eco AI" })).toBeVisible();
      expect(within(log()).getByText("Nice to meet you.")).toBeInTheDocument();
    }
    for (const page of ["/checkout", "/login", "/dashboard"]) {
      await user.click(screen.getByRole("link", { name: `go ${page}` }));
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Ask Eco AI" })).not.toBeInTheDocument();
    }
    await user.click(screen.getByRole("link", { name: "go /cart" }));
    if (!screen.queryByRole("dialog")) await user.click(screen.getByRole("button", { name: "Ask Eco AI" }));
    expect(within(log()).getByText("Nice to meet you.")).toBeInTheDocument();
  });

  it("starts empty after a logout", async () => {
    mockAgent(step(...say("Nice to meet you.")));
    const { ask, store, user } = await openChat();
    await ask("hello");
    await within(log()).findByText("Nice to meet you.");
    act(() => void store.dispatch(resetAssistant()));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Ask Eco AI" }));
    expect(await screen.findByRole("dialog")).toBeVisible();
    expect(screen.queryByText("Nice to meet you.")).not.toBeInTheDocument();
    expect(screen.queryByText("hello")).not.toBeInTheDocument();
  });
});
