// A soft, uneven edge between two regions, like a stream bank.
// Paint it in the colour of the region below; it sits on top of the one above.
type TCurrentEdgeProps = {
  className?: string;
  flip?: boolean;
};

const CurrentEdge = ({ className = "", flip = false }: TCurrentEdgeProps) => (
  <svg
    viewBox="0 0 1440 90"
    preserveAspectRatio="none"
    aria-hidden="true"
    focusable="false"
    className={`block w-full h-[48px] md:h-[90px] ${flip ? "-scale-x-100" : ""} ${className}`}
  >
    <path
      d="M0 62C138 30 262 18 410 38c150 20 238 52 404 40 170-12 250-70 420-66 92 2 156 18 206 34V90H0z"
      fill="currentColor"
    />
  </svg>
);

export default CurrentEdge;
