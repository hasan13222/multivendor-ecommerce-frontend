import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from "react";
import { FiArrowUp, FiX } from "react-icons/fi";
import { Link, useNavigate } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "../../redux/hooks";
import { useGetCategoriesQuery } from "../../redux/features/category/categoryApi";
import { setFilterValues } from "../../redux/features/product/productQuerySlice";
import { TAssistantQuery } from "../../utils/assistantQuery";
import { pebbleShape } from "../../utils/pebbleShape";
import { NO_MAX_PRICE } from "../page/Products/useProductFilters";
import EcoOrb from "./EcoOrb";
import { useAssistantChat } from "./useAssistantChat";

type TAssistantPanelProps = {
  isOpen: boolean;
  onClose: () => void;
};

// on phones the panel covers the page, so following a link has to close it
const coversPage = () => window.matchMedia?.("(max-width: 639px)").matches;

const AssistantPanel = ({ isOpen, onClose }: TAssistantPanelProps) => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const question = useAppSelector((state) => state.assistant.question);
  const { data, isLoading: categoriesLoading } = useGetCategoriesQuery(undefined, { skip: !isOpen });
  const categories = (data?.data ?? []).map((category) => category.name);
  const { messages, isThinking, ask } = useAssistantChat(categories);

  const [text, setText] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const handledQuestion = useRef(0);

  useEffect(() => {
    if (isOpen) inputRef.current?.focus({ preventScroll: true });
  }, [isOpen]);

  // a question carried over from the hero search, once the categories are known
  useEffect(() => {
    if (!isOpen || !question || categoriesLoading || isThinking) return;
    if (handledQuestion.current === question.id) return;
    handledQuestion.current = question.id;
    ask(question.text);
  }, [isOpen, question, categoriesLoading, isThinking, ask]);

  // keep the newest message in view
  useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [messages, isThinking]);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isThinking || !text.trim()) return;
    ask(text);
    setText("");
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape") onClose();
  };

  const followLink = () => {
    if (coversPage()) onClose();
  };

  const seeAll = ({ searchTerm, category, minPrice, maxPrice, sort }: TAssistantQuery) => {
    dispatch(
      setFilterValues({
        searchTerm,
        category,
        sort,
        minPrice: minPrice ?? 0,
        maxPrice: maxPrice ?? NO_MAX_PRICE,
        page: 1,
      })
    );
    navigate("/products");
    followLink();
  };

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
        aria-label="Conversation"
        tabIndex={0}
        className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain px-4 py-5 focus-visible:-outline-offset-4"
      >
        <p className="assistant-bubble">
          How can I help you today? Tell me what you’re looking for, and your budget if you have one.
        </p>
        {messages.length === 0 && !isThinking && (
          <ul aria-label="Suggestions" className="flex flex-wrap gap-2">
            {suggestions.map((suggestion) => (
              <li key={suggestion}>
                <button
                  type="button"
                  onClick={() => {
                    // the button is about to go: keep focus in the panel
                    inputRef.current?.focus({ preventScroll: true });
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

        {messages.map((message) =>
          message.from === "shopper" ? (
            <p key={message.id} className="assistant-bubble assistant-bubble--shopper">
              <span className="sr-only">You: </span>
              {message.text}
            </p>
          ) : (
            <div key={message.id} className="assistant-bubble">
              <p>{message.text}</p>
              {message.products && (
                <ul className="-mx-2 mt-2">
                  {message.products.map((product) => (
                    <li key={product.id}>
                      <Link
                        to={`/products/${product.id}`}
                        onClick={followLink}
                        className="flex items-center gap-3 rounded-2xl p-2 transition-colors hover:bg-shell/70"
                      >
                        <span className={`h-12 w-12 shrink-0 overflow-hidden bg-shell ${pebbleShape(product.id)}`}>
                          <img src={product.images[0]} alt="" className="h-full w-full object-cover" />
                        </span>
                        <span className="min-w-0 flex-1 font-semibold leading-tight line-clamp-2">
                          {product.name}
                        </span>
                        <span className="price font-display font-bold text-primary">${product.price}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
              {message.seeAll && (
                <button
                  type="button"
                  onClick={() => message.seeAll && seeAll(message.seeAll.query)}
                  className="mt-1 min-h-[2.75rem] font-semibold text-primary underline"
                >
                  See all {message.seeAll.total}
                </button>
              )}
              {message.links && (
                <ul className="mt-1 flex flex-wrap gap-x-5">
                  {message.links.map(({ to, label }) => (
                    <li key={to}>
                      <Link
                        to={to}
                        onClick={followLink}
                        className="inline-flex min-h-[2.75rem] items-center font-semibold text-primary underline"
                      >
                        {label}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )
        )}
        {isThinking && (
          <p className="flex items-center gap-2.5 text-sm text-muted">
            <EcoOrb className="h-6 w-6" star={false} />
            Looking through the shops…
          </p>
        )}
      </div>

      <form onSubmit={handleSubmit} className="relative px-3 pb-3">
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
          maxLength={200}
          className="field min-h-[3.25rem] pr-14"
        />
        <button
          type="submit"
          aria-label="Send"
          disabled={isThinking || !text.trim()}
          className="pebble-c absolute right-5 top-1.5 flex h-10 w-10 items-center justify-center bg-primary text-shell transition-colors disabled:bg-secondary disabled:text-muted"
        >
          <FiArrowUp size={20} aria-hidden="true" />
        </button>
      </form>
    </section>
  );
};

export default AssistantPanel;
