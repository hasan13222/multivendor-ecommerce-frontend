import { useCallback, useRef, useState } from "react";
import { useLazyGetProductsQuery } from "../../redux/features/product/productApi";
import { TProduct } from "../../types/productType";
import {
  describeQuery,
  isEmptyQuery,
  isHelpRequest,
  parseAssistantQuery,
  searchAttempts,
  TAssistantQuery,
} from "../../utils/assistantQuery";

const SHOWN = 3;

type TReply = {
  text: string;
  products?: TProduct[];
  // set when the product page has more than the reply shows
  seeAll?: { query: TAssistantQuery; total: number };
  links?: { to: string; label: string }[];
};
export type TAssistantMessage = TReply & { id: number; from: "shopper" | "eco" };

// The conversation. To put a language model behind Eco AI, replace `answer`.
export function useAssistantChat(categories: string[]) {
  const [messages, setMessages] = useState<TAssistantMessage[]>([]);
  const [isThinking, setIsThinking] = useState(false);
  const [getProducts] = useLazyGetProductsQuery();
  const nextId = useRef(1);
  const busy = useRef(false);

  const answer = async (text: string): Promise<TReply> => {
    if (isHelpRequest(text)) {
      return {
        text: "I can only help you find products for now. These pages cover the rest:",
        links: [
          { to: "/my-order", label: "My orders" },
          { to: "/contact", label: "Contact us" },
        ],
      };
    }

    const asked = parseAssistantQuery(text, categories);
    if (isEmptyQuery(asked)) {
      // "show me popular products" names nothing to search for, but is a fair request
      if (!/\b(?:popular|best|recommend|suggest|products?)\b/i.test(text)) {
        return { text: "Tell me what you need, like “bamboo brush under $20”, and I’ll look for it." };
      }
    }

    for (const query of searchAttempts(asked)) {
      const { data, meta } = await getProducts({ ...query, limit: SHOWN }, true).unwrap();
      if (data.length === 0) continue;
      const total = meta?.total ?? data.length;
      const found = `Here ${total === 1 ? "is" : "are"} ${describeQuery(query)}.`;
      return {
        text:
          query.searchTerm === asked.searchTerm
            ? isEmptyQuery(asked)
              ? "Here are products from the shops people follow most."
              : found
            : `I found nothing for “${asked.searchTerm}”. The closest I have is ${describeQuery(query)}.`,
        products: data.slice(0, SHOWN),
        seeAll: total > SHOWN ? { query, total } : undefined,
      };
    }
    return {
      text: `I found no match for ${describeQuery(asked)}. Try another word or a wider budget.`,
    };
  };

  const answerRef = useRef(answer);
  answerRef.current = answer;

  const ask = useCallback(async (raw: string) => {
    const text = raw.trim();
    if (!text || busy.current) return;
    busy.current = true;
    const add = (from: TAssistantMessage["from"], reply: TReply) => {
      const message = { ...reply, from, id: nextId.current++ };
      setMessages((all) => [...all, message]);
    };

    add("shopper", { text });
    setIsThinking(true);
    try {
      add("eco", await answerRef.current(text));
    } catch {
      add("eco", { text: "I couldn’t reach the shops just now. Please try again in a moment." });
    } finally {
      busy.current = false;
      setIsThinking(false);
    }
  }, []);

  return { messages, isThinking, ask };
}
