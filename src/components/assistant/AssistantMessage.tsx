import { isToolUIPart, type ToolUIPart } from "ai";
import { Link } from "react-router-dom";
import ProductGrid from "./cards/ProductGrid";
import type { TAssistantMessage } from "./conversation";
import type { TProductFilters } from "./toolOutputs";
import ToolResult from "./ToolResult";

type TAssistantMessageProps = {
  message: TAssistantMessage;
  confirming: string[];
  isLive: boolean;
  onFollow: () => void;
  onSeeAll: (filters: TProductFilters) => void;
  onAnswerReplace: (toolCallId: string, input: unknown, replace: boolean) => void;
};

const foundNothing = (part: TAssistantMessage["parts"][number]) =>
  part.type === "tool-searchProducts" &&
  part.state === "output-available" &&
  "products" in part.output &&
  part.output.products.length === 0;

// Text is always drawn as plain text, so markup in a reply or a product name stays literal.
const AssistantMessage = ({
  message,
  confirming,
  isLive,
  onFollow,
  onSeeAll,
  onAnswerReplace,
}: TAssistantMessageProps) => {
  if (message.role === "user") {
    return (
      <p className="assistant-bubble assistant-bubble--shopper whitespace-pre-wrap">
        <span className="sr-only">You: </span>
        {message.parts.map((part) => (part.type === "text" ? part.text : "")).join("")}
      </p>
    );
  }

  return (
    <>
      {message.parts.map((part, i) => {
        if (part.type === "text") {
          const text = part.text.trim();
          return text ? (
            <p key={i} className="assistant-bubble whitespace-pre-wrap">
              {text}
            </p>
          ) : null;
        }
        if (part.type === "data-keyword") {
          const { text, results, links } = part.data;
          return (
            <div key={i} className="flex flex-col gap-3">
              <p className="assistant-bubble">{text}</p>
              {results && <ProductGrid {...results} onFollow={onFollow} onSeeAll={onSeeAll} />}
              {links && (
                <ul className="flex flex-wrap gap-x-5 px-1">
                  {links.map(({ to, label }) => (
                    <li key={to}>
                      <Link
                        to={to}
                        onClick={onFollow}
                        className="inline-flex min-h-[2.75rem] items-center font-semibold text-primary underline"
                      >
                        {label}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        }
        if (!isToolUIPart(part) || part.type === "dynamic-tool") return null;
        // a first search that found nothing and was tried again with other words is only noise
        const searchedAgain = message.parts.slice(i + 1).some((later) => later.type === "tool-searchProducts");
        if (foundNothing(part) && searchedAgain) return null;
        return (
          <ToolResult
            key={part.toolCallId}
            part={part as ToolUIPart}
            isConfirming={confirming.includes(part.toolCallId)}
            isLive={isLive}
            onFollow={onFollow}
            onSeeAll={onSeeAll}
            onAnswerReplace={(replace) => onAnswerReplace(part.toolCallId, part.input, replace)}
          />
        );
      })}
    </>
  );
};

export default AssistantMessage;
