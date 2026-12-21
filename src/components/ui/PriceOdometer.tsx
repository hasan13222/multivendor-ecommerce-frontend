import { CSSProperties } from "react";
import { useInView } from "../../hooks/useInView";
import { useReducedMotion } from "../../hooks/useReducedMotion";

type TPriceOdometerProps = {
  value: number | string;
  className?: string;
};

// The price rolls into place once, digit by digit, like an odometer.
// The real price is always the element's only text: the rolling digits are
// drawn with CSS, so screen readers, copy and tests read the true value.
// It never shows a different number at rest. Plain text under reduced motion.
const PriceOdometer = ({ value, className = "" }: TPriceOdometerProps) => {
  const reduce = useReducedMotion();
  const [ref, view] = useInView<HTMLParagraphElement>({ once: true });
  const text = `$${value}`;

  if (reduce) return <p className={className}>{text}</p>;

  let digitIndex = 0;
  return (
    <p ref={ref} className={`odometer ${view === "in" ? "is-rolling" : ""} ${className}`}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className="odometer-face">
        {[...text].map((ch, i) =>
          /\d/.test(ch) ? (
            <span
              key={i}
              className="odometer-digit"
              style={{ "--digit": ch, "--order": digitIndex++ } as CSSProperties}
            />
          ) : (
            <span key={i} className="odometer-symbol" data-symbol={ch} />
          )
        )}
      </span>
    </p>
  );
};

export default PriceOdometer;
