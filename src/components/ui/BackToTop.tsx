import { FaAngleUp } from "react-icons/fa";

// Floating "back to top" pebble used on long product listings,
// resting above the Eco AI orb.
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
      className="pebble-b settle fixed z-50 bottom-[5.75rem] right-[1.375rem] flex h-14 w-14 flex-col items-center justify-center bg-slate text-shell text-xs font-semibold shadow-[0_16px_30px_-16px_rgb(23_32_26/0.8)] hover:bg-primary hover:pebble-d"
    >
      <FaAngleUp aria-hidden="true" />
      <span>Top</span>
    </button>
  );
};

export default BackToTop;
