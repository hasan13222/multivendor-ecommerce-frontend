import { FaAngleUp } from "react-icons/fa";

// Floating "back to top" button used on long product listings.
const BackToTop = () => {
  return (
    <button
      type="button"
      aria-label="Back to top"
      onClick={() => {
        const reduceMotion = window.matchMedia?.(
          "(prefers-reduced-motion: reduce)"
        ).matches;
        window.scrollTo({ top: 0, left: 0, behavior: reduceMotion ? "auto" : "smooth" });
      }}
      className="fixed z-50 bottom-5 right-5 flex flex-col items-center py-1 rounded-sm px-3 bg-primary text-white hover:bg-txtColor"
    >
      <FaAngleUp aria-hidden="true" />
      <span>Top</span>
    </button>
  );
};

export default BackToTop;
