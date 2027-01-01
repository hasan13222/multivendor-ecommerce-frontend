// How Eco AI reads a request. There is no language model behind it yet: it picks
// out the item, category, budget and order, and the product search does the rest.
export type TAssistantQuery = {
  searchTerm: string;
  category: string;
  minPrice?: number;
  maxPrice?: number;
  sort: "" | "price_asc" | "price_desc";
};

const AMOUNT = String.raw`\$?\s*(\d+(?:\.\d+)?)\s*(?:dollars?|usd|bucks)?`;
const BETWEEN = new RegExp(String.raw`\b(?:between|from)\s+${AMOUNT}\s*(?:and|to|-|–)\s*${AMOUNT}`);
const AT_MOST = new RegExp(
  String.raw`\b(?:under|below|less than|cheaper than|up to|upto|at most|within|max(?:imum)?)\s+${AMOUNT}`
);
const AT_LEAST = new RegExp(String.raw`\b(?:over|above|more than|at least|min(?:imum)?)\s+${AMOUNT}`);
const CHEAPEST = /\b(?:cheap(?:est)?|lowest price|affordable|inexpensive)\b/;
const PRICIEST = /\b(?:most expensive|priciest|highest price)\b/;

const HELP =
  /\b(?:track|my orders?|order status|cancel|refunds?|returns?|deliver(?:y|ed)?|shipping|payments?)\b/;

const FILLER = new Set(
  (
    "a an and any anything are around best budget buy can could do does eco ecohub find for friendly get " +
    "gift gifts give good have hello help hey hi i i'd i'm im in is it item items like looking me " +
    "most my need of on one or please popular price priced product products recommend search sell shop " +
    "shopping show some something suggest thank thanks that the there to us want we what whats what's " +
    "which with would you your"
  ).split(" ")
);

// "bottles" finds both "bottle" and "bottles": the search matches part of a word
const stem = (word: string) => {
  if (/(?:sh|ch|x|ss)es$/.test(word)) return word.slice(0, -2);
  return word.length > 3 && /[^s]s$/.test(word) ? word.slice(0, -1) : word;
};

const toWords = (text: string) => text.toLowerCase().match(/[\p{L}\p{N}][\p{L}\p{N}'-]*/gu) ?? [];

export const isHelpRequest = (text: string) => HELP.test(text.toLowerCase());

export function parseAssistantQuery(text: string, categories: string[] = []): TAssistantQuery {
  let rest = text.toLowerCase().replace(/’/g, "'");
  const query: TAssistantQuery = { searchTerm: "", category: "", sort: "" };

  const take = (pattern: RegExp) => {
    const match = rest.match(pattern);
    if (match) rest = rest.replace(pattern, " ");
    return match;
  };

  const between = take(BETWEEN);
  if (between) {
    const [low, high] = [Number(between[1]), Number(between[2])].sort((a, b) => a - b);
    query.minPrice = low;
    query.maxPrice = high;
  } else {
    const most = take(AT_MOST);
    const least = take(AT_LEAST);
    if (most) query.maxPrice = Number(most[1]);
    if (least) query.minPrice = Number(least[1]);
  }

  if (take(PRICIEST)) query.sort = "price_desc";
  else if (take(CHEAPEST)) query.sort = "price_asc";

  let words = toWords(rest).map(stem);

  // the longest category named in the request wins ("Home Decor" before "Home")
  const byLength = [...categories].sort((a, b) => b.length - a.length);
  for (const name of byLength) {
    const wanted = toWords(name).map(stem);
    const at = wanted.length
      ? words.findIndex((_, i) => wanted.every((word, j) => words[i + j] === word))
      : -1;
    if (at >= 0) {
      query.category = name;
      words = [...words.slice(0, at), ...words.slice(at + wanted.length)];
      break;
    }
  }

  query.searchTerm = words.filter((word) => !FILLER.has(word)).join(" ");
  return query;
}

export const isEmptyQuery = (q: TAssistantQuery) =>
  !q.searchTerm && !q.category && !q.sort && q.minPrice === undefined && q.maxPrice === undefined;

// The searches to try in turn until one finds something: everything asked for,
// then single words (last first, usually the thing itself), then the category.
// The budget is never dropped.
export function searchAttempts(query: TAssistantQuery): TAssistantQuery[] {
  const words = query.searchTerm.split(" ").filter(Boolean);
  const attempts = [query];
  if (words.length > 1) {
    words
      .slice(-3)
      .reverse()
      .forEach((searchTerm) => attempts.push({ ...query, searchTerm }));
  }
  if (query.category && words.length > 0) attempts.push({ ...query, searchTerm: "" });
  return attempts;
}

// "bottle in Kitchen, $5 to $20"
export function describeQuery({ searchTerm, category, minPrice, maxPrice }: TAssistantQuery) {
  const what = searchTerm
    ? `“${searchTerm}”${category ? ` in ${category}` : ""}`
    : category || "products";
  if (minPrice !== undefined && maxPrice !== undefined) return `${what} from $${minPrice} to $${maxPrice}`;
  if (maxPrice !== undefined) return `${what} up to $${maxPrice}`;
  if (minPrice !== undefined) return `${what} from $${minPrice}`;
  return what;
}
