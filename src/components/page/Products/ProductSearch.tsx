import { FormEvent, useEffect, useRef, useState } from "react";
import { FiSearch, FiX } from "react-icons/fi";

type TProductSearchProps = {
  id: string;
  value: string;
  onSearch: (term: string) => void;
  className?: string;
};

// Searches as you type (after a short pause), or at once on Enter.
const DEBOUNCE_MS = 350;

const ProductSearch = ({ id, value, onSearch, className = "" }: TProductSearchProps) => {
  const [text, setText] = useState(value);
  const timer = useRef<number>();

  // follow the store when the term changes elsewhere (a chip, Clear all)
  useEffect(() => {
    setText(value);
  }, [value]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const commit = (term: string) => {
    window.clearTimeout(timer.current);
    if (term.trim() !== value) onSearch(term.trim());
  };

  const handleChange = (next: string) => {
    setText(next);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => commit(next), DEBOUNCE_MS);
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    commit(text);
  };

  return (
    <form role="search" onSubmit={handleSubmit} className={`relative ${className}`}>
      <label htmlFor={id} className="sr-only">
        Search products
      </label>
      <FiSearch
        aria-hidden="true"
        className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted"
      />
      <input
        id={id}
        name="searchText"
        type="search"
        value={text}
        onChange={(e) => handleChange(e.target.value)}
        className="field toolbar-search pl-10 pr-10"
        placeholder="Search products…"
        autoComplete="off"
      />
      {text && (
        <button
          type="button"
          onClick={() => {
            setText("");
            commit("");
          }}
          aria-label="Clear search"
          className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center pebble-b text-muted transition-colors hover:bg-secondary hover:text-txtColor"
        >
          <FiX aria-hidden="true" />
        </button>
      )}
    </form>
  );
};

export default ProductSearch;
