import { FormEvent, KeyboardEvent, useCallback, useEffect, useRef, useState } from "react";
import { FiArrowUp, FiSquare, FiX } from "react-icons/fi";
import { useAppSelector } from "../../redux/hooks";
import { useGetCategoriesQuery } from "../../redux/features/category/categoryApi";
import AssistantMessage from "./AssistantMessage";
import EcoOrb from "./EcoOrb";
import { useAssistantChat } from "./useAssistantChat";

type TAssistantPanelProps = {
  isOpen: boolean;
  onClose: () => void;
};

// on phones the panel covers the page, so following a link has to close it
const coversPage = () => window.matchMedia?.("(max-width: 639px)").matches;

// This file brings in the AI SDK: EcoAssistant loads it when the chat is first opened.
const AssistantPanel = ({ isOpen, onClose }: TAssistantPanelProps) => {
  const question = useAppSelector((state) => state.assistant.question);
  const { data } = useGetCategoriesQuery(undefined, { skip: !isOpen });
  const categories = (data?.data ?? []).map((category) => category.name);

  const followLink = useCallback(() => {
    if (coversPage()) onClose();
  }, [onClose]);
  const chat = useAssistantChat(followLink);
  const { messages, isBusy } = chat;

  const [text, setText] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const isAtEnd = useRef(true);

  useEffect(() => {
    if (isOpen) inputRef.current?.focus({ preventScroll: true });
  }, [isOpen]);

  const ask = (value: string) => {
    isAtEnd.current = true;
    return chat.ask(value);
  };
  const askRef = useRef(ask);
  askRef.current = ask;

  // a question carried over from the hero search, asked once
  const handledQuestion = useRef(0);
  useEffect(() => {
    if (!isOpen || !question || isBusy || handledQuestion.current === question.id) return;
    // after the mount has settled: useChat stops its requests when it unmounts, which
    // StrictMode does once to every new component
    const timer = window.setTimeout(() => {
      handledQuestion.current = question.id;
      askRef.current(question.text);
    });
    return () => window.clearTimeout(timer);
  }, [isOpen, question, isBusy]);

  // keep the newest text in view, unless the shopper has scrolled up to read
  useEffect(() => {
    const log = logRef.current;
    if (log && isAtEnd.current) log.scrollTop = log.scrollHeight;
  }, [messages, isBusy, chat.confirming]);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isBusy || !text.trim()) return;
    ask(text);
    // a refused card number goes too: it must not stay on screen
    setText("");
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape") onClose();
  };

  // a button that is about to go must not take the focus with it
  const focusInput = () => inputRef.current?.focus({ preventScroll: true });

  const suggestions = [
    ...categories.slice(0, 2).map((name) => `Show me ${name}`),
    "Something under $25",
    "Popular products",
  ];

  return (
    <section
      role="dialog"
      aria-label="Eco AI"
      data-open={isOpen}
      data-own-scroll
      onKeyDown={handleKeyDown}
      className="assistant-panel"
      style={{ visibility: isOpen ? "visible" : "hidden" }}
    >
      <div className="flex items-center gap-3 bg-primary py-3 pl-5 pr-3 text-shell">
        <EcoOrb className="h-8 w-8" star={false} />
        <h2 className="flex-1 font-display text-lg font-bold">Eco AI</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Eco AI"
          className="pebble-b flex h-11 w-11 items-center justify-center transition-colors hover:bg-shell/15 focus-visible:outline-shell"
        >
          <FiX size={20} aria-hidden="true" />
        </button>
      </div>

      <div
        ref={logRef}
        role="log"
        // finished replies are announced below, once, instead of every streamed piece
        aria-live="off"
        aria-label="Conversation"
        onScroll={({ currentTarget: log }) => {
          isAtEnd.current = log.scrollHeight - log.scrollTop - log.clientHeight < 80;
        }}
        tabIndex={0}
        className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain px-4 py-5 focus-visible:-outline-offset-4"
      >
        <p className="assistant-bubble">
          How can I help you today? I can find and compare products, fill your cart and get you to checkout.
        </p>
        {messages.length === 0 && !isBusy && (
          <ul aria-label="Suggestions" className="flex flex-wrap gap-2">
            {suggestions.map((suggestion) => (
              <li key={suggestion}>
                <button
                  type="button"
                  onClick={() => {
                    focusInput();
                    ask(suggestion);
                  }}
                  className="filter-chip text-left"
                >
                  {suggestion}
                </button>
              </li>
            ))}
          </ul>
        )}

        {messages.map((message, i) => (
          <AssistantMessage
            key={message.id}
            message={message}
            confirming={chat.confirming}
            isLive={isBusy && i === messages.length - 1}
            onFollow={followLink}
            onSeeAll={chat.openProducts}
            onAnswerReplace={(toolCallId, input, replace) => {
              focusInput();
              void chat.answerReplace(toolCallId, input, replace);
            }}
          />
        ))}
        {isBusy && (
          <p className="flex items-center gap-2.5 text-sm text-muted">
            <EcoOrb className="h-6 w-6" star={false} />
            One moment…
          </p>
        )}
        {chat.isInterrupted && (
          <div className="assistant-card flex flex-wrap items-center gap-3 p-4">
            <p className="flex-1">The reply was interrupted.</p>
            <button
              type="button"
              className="btn-moss"
              onClick={() => {
                focusInput();
                chat.retry();
              }}
            >
              Try again
            </button>
          </div>
        )}
      </div>

      <p role="status" className="sr-only">
        {chat.announcement}
      </p>
      {chat.notice && (
        <p role="alert" className="px-5 pb-2 text-sm font-semibold text-danger">
          {chat.notice}
        </p>
      )}

      <form onSubmit={handleSubmit} className="relative px-3">
        <label htmlFor="assistant-input" className="sr-only">
          Ask Eco AI anything
        </label>
        <input
          ref={inputRef}
          id="assistant-input"
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Ask anything…"
          autoComplete="off"
          maxLength={1000}
          className="field min-h-[3.25rem] pr-14"
        />
        {isBusy ? (
          <button
            type="button"
            aria-label="Stop"
            onClick={() => {
              focusInput();
              chat.stop();
            }}
            className="pebble-c absolute right-5 top-1.5 flex h-10 w-10 items-center justify-center bg-primary text-shell transition-colors"
          >
            <FiSquare size={16} aria-hidden="true" />
          </button>
        ) : (
          <button
            type="submit"
            aria-label="Send"
            disabled={!text.trim()}
            className="pebble-c absolute right-5 top-1.5 flex h-10 w-10 items-center justify-center bg-primary text-shell transition-colors disabled:bg-secondary disabled:text-muted"
          >
            <FiArrowUp size={20} aria-hidden="true" />
          </button>
        )}
      </form>
      <p className="px-5 pb-3 pt-2 text-xs leading-snug text-muted">
        Messages are processed by an external AI service, which can make mistakes. Never share card details here.
      </p>
    </section>
  );
};

export default AssistantPanel;
