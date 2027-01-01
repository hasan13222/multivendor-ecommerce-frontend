import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, generateId } from "ai";
import { useEffect, useRef, useState } from "react";
import { matchPath, useLocation } from "react-router-dom";
import { useAppDispatch } from "../../redux/hooks";
import { API_URL } from "../../redux/api/baseApi";
import { containsCardNumber } from "../../utils/cardNumber";
import {
  cutToLastTool,
  describeReply,
  hasReply,
  shouldContinue,
  toHistory,
  type TAssistantMessage,
} from "./conversation";
import { keywordAnswer } from "./keywordAnswer";
import { isBrowserTool, type TBrowserTool } from "./toolOutputs";
import { useBrowserTools, type TBrowserOutput } from "./useBrowserTools";
import { isId, useOpenPage } from "./useOpenPage";

const CARD_NOTICE =
  "That looks like a card number, so I didn’t send it. Please enter card details only on the checkout page.";
const LIMIT_NOTICE = "Only simple product search is available for now.";

/** The product or shop on screen, so that "this one" means something. */
const pageContext = (pathname: string) => {
  const shopId = matchPath("/products/shop/:shopId", pathname)?.params.shopId;
  const productId = matchPath("/products/:productId", pathname)?.params.productId;
  return { ...(isId(shopId) ? { shopId } : {}), ...(isId(productId) ? { productId } : {}) };
};

// The conversation with the agent. The server streams text and looks things up; the cart,
// checkout summary and navigation run here (useBrowserTools).
export function useAssistantChat(onNavigate: () => void) {
  const dispatch = useAppDispatch();
  const { pathname } = useLocation();
  const context = useRef({});
  context.current = pageContext(pathname);

  const { openPage, openProducts } = useOpenPage(onNavigate);
  const tools = useBrowserTools(openPage);

  const [notice, setNotice] = useState("");
  const [announcement, setAnnouncement] = useState("");
  const [running, setRunning] = useState(0);
  // tool calls waiting for the shopper's "Replace cart" or "Keep my cart"
  const [confirming, setConfirming] = useState<string[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  // the reply ended normally, but with nothing in it
  const [isEmptyReply, setIsEmptyReply] = useState(false);
  const [isStopped, setIsStopped] = useState(false);
  const stopped = useRef(false);
  const setStopped = (value: boolean) => {
    stopped.current = value;
    setIsStopped(value);
  };

  const [transport] = useState(
    () =>
      new DefaultChatTransport<TAssistantMessage>({
        api: `${API_URL}/assistant/chat`,
        prepareSendMessagesRequest: ({ messages }) => ({
          body: { messages: toHistory(messages), context: context.current },
        }),
      }),
  );

  const report = (tool: TBrowserTool, toolCallId: string, output: TBrowserOutput) =>
    // the SDK wants one tool's output type here, and this is any of them
    chat.addToolOutput({ tool, toolCallId, output } as Parameters<typeof chat.addToolOutput>[0]);

  const runTool = async (tool: TBrowserTool, toolCallId: string, input: unknown) => {
    setRunning((n) => n + 1);
    try {
      const output = await tools.run(toolCallId, tool, input);
      if (output === "confirm") setConfirming((ids) => [...new Set([...ids, toolCallId])]);
      else await report(tool, toolCallId, output);
    } finally {
      setRunning((n) => n - 1);
    }
  };

  const chat = useChat<TAssistantMessage>({
    transport,
    sendAutomaticallyWhen: ({ messages }) => !stopped.current && shouldContinue(messages),
    onFinish: ({ message, isAbort, isError }) => setIsEmptyReply(!isAbort && !isError && !hasReply(message)),
    // not awaited: the stream has to go on while the tool runs
    onToolCall: ({ toolCall }) => {
      if (!toolCall.dynamic && isBrowserTool(toolCall.toolName)) {
        void runTool(toolCall.toolName, toolCall.toolCallId, toolCall.input);
      }
    },
  });
  const { messages, status, error } = chat;
  const last = messages[messages.length - 1];

  // Nothing came back at all: the keyword search answers instead.
  const needsFallback = isEmptyReply || (status === "error" && !hasReply(last));
  const isBusy =
    status === "submitted" ||
    status === "streaming" ||
    running > 0 ||
    isSearching ||
    needsFallback ||
    (status === "ready" && !isStopped && shouldContinue(messages));

  useEffect(() => {
    if (!needsFallback) return;
    const at = messages.map((message) => message.role).lastIndexOf("user");
    const question = messages[at]?.parts.map((part) => (part.type === "text" ? part.text : "")).join("") ?? "";
    if ((error as { statusCode?: number } | undefined)?.statusCode === 429) setNotice(LIMIT_NOTICE);
    setIsSearching(true);
    void keywordAnswer(question, dispatch).then((data) => {
      chat.setMessages([
        ...messages.slice(0, at + 1),
        { id: generateId(), role: "assistant", parts: [{ type: "data-keyword", data }] },
      ]);
      chat.clearError();
      setIsEmptyReply(false);
      setIsSearching(false);
    });
    // runs once per failure: everything it reads belongs to that failure
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [needsFallback]);

  // A finished reply is announced once, not word by word.
  const wasBusy = useRef(false);
  useEffect(() => {
    if (isBusy) setAnnouncement("");
    else if (wasBusy.current) {
      const ending =
        status === "error"
          ? "The reply was interrupted."
          : confirming.length > 0
            ? "Replace your cart? Choose Replace cart or Keep my cart."
            : "";
      setAnnouncement([describeReply(last), ending].filter(Boolean).join(" "));
    }
    wasBusy.current = isBusy;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isBusy]);

  /** Returns false when the text was not sent. */
  const ask = (raw: string) => {
    const text = raw.trim();
    if (!text || isBusy) return false;
    if (containsCardNumber(text)) {
      setNotice(CARD_NOTICE);
      return false;
    }
    setNotice("");
    setStopped(false);
    if (confirming.length > 0) {
      // Typing on instead of choosing means no. The model can't go on with an open tool call.
      chat.setMessages((all) =>
        all.map((message) => ({
          ...message,
          parts: message.parts.map((part) => {
            if (part.type !== "tool-addToCart" || !confirming.includes(part.toolCallId)) return part;
            const { productId = "", quantity = 1 } = (part.input ?? {}) as { productId?: string; quantity?: number };
            return {
              type: part.type,
              toolCallId: part.toolCallId,
              callProviderMetadata: part.callProviderMetadata,
              input: part.input,
              state: "output-available" as const,
              output: { status: "declined" as const, productId, quantity },
            };
          }),
        })),
      );
      setConfirming([]);
    }
    void chat.sendMessage({ text });
    return true;
  };

  const answerReplace = async (toolCallId: string, input: unknown, replace: boolean) => {
    if (!confirming.includes(toolCallId)) return;
    setRunning((n) => n + 1);
    setConfirming((ids) => ids.filter((id) => id !== toolCallId));
    try {
      const output = await tools.answerReplace(toolCallId, input, replace);
      if (output !== "confirm") await report("addToCart", toolCallId, output);
    } finally {
      setRunning((n) => n - 1);
    }
  };

  const stop = () => {
    setStopped(true);
    void chat.stop();
  };

  const retry = () => {
    setStopped(false);
    const rest = last && cutToLastTool(last);
    if (!rest) {
      void chat.regenerate();
      return;
    }
    chat.setMessages([...messages.slice(0, -1), rest]);
    void chat.sendMessage();
  };

  return {
    messages,
    notice,
    announcement,
    confirming,
    isBusy,
    isInterrupted: status === "error" && !isBusy,
    ask,
    stop,
    retry,
    answerReplace,
    openProducts,
  };
}
