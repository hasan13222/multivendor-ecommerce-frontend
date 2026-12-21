import { useId } from "react";

const W1 = "M0 66 q10 -3 20 0" + " t20 0".repeat(23);
const W2 = "M0 80 q12 -2.5 24 0" + " t24 0".repeat(19);
const W3 = "M0 94 q14 -2 28 0" + " t28 0".repeat(19);

// A leaf drifting on a slow stream: the water flows past in three currents,
// the leaf bobs and turns, and ripples spread from where it rests.
// Used as the default antd Spin indicator (see main.tsx); purely decorative,
// the Spin's tip carries the text.
const RiverLoader = () => {
  const id = useId().replace(/:/g, "");
  const fade = `river-fade-${id}`;
  const mask = `river-mask-${id}`;

  return (
    <span className="river-loader" aria-hidden="true">
      <svg viewBox="0 0 220 120" width="300" height="164" focusable="false">
        <defs>
          {/* the stream fades out at both banks */}
          <linearGradient id={fade} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#fff" stopOpacity="0" />
            <stop offset="0.22" stopColor="#fff" stopOpacity="1" />
            <stop offset="0.78" stopColor="#fff" stopOpacity="1" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <mask id={mask}>
            <rect width="300" height="164" fill={`url(#${fade})`} />
          </mask>
        </defs>

        <g mask={`url(#${mask})`} fill="none" strokeLinecap="round">
          <path className="river-current river-current-1" d={W1} stroke="currentColor" strokeWidth="2.6" opacity="0.6" />
          <path className="river-current river-current-2" d={W2} stroke="currentColor" strokeWidth="2.1" opacity="0.4" />
          <path className="river-current river-current-3" d={W3} stroke="currentColor" strokeWidth="1.6" opacity="0.25" />
          {/* ripples spreading from the leaf */}
          <ellipse className="river-ripple" cx="110" cy="68" rx="22" ry="4" stroke="currentColor" strokeWidth="1.4" />
          <ellipse className="river-ripple river-ripple-late" cx="110" cy="68" rx="22" ry="4" stroke="currentColor" strokeWidth="1.4" />
        </g>

        {/* a small far leaf, drifting behind */}
        <g transform="translate(68 76) scale(1.3) translate(-68 -76)">
        <g className="river-leaf river-leaf-far">
          <path d="M58 76c5-6 13-7 20-2-5 6-13 7-20 2z" fill="#d6a943" opacity="0.85" />
        </g>
        </g>

        {/* the leaf */}
        <g transform="translate(110 60) scale(1.45) translate(-110 -60)">
        <g className="river-leaf">
          <path d="M84 62c10-15 34-19 52-6-10 14-34 18-52 6z" fill="#2f4a2e" />
          <path d="M86 62c14-4 32-6 48-6" stroke="#d6a943" strokeWidth="1.6" fill="none" strokeLinecap="round" />
          <path d="M100 60l6-6M112 58l6-6M112 59l5 5M100 61l5 4" stroke="#d6a943" strokeWidth="1" fill="none" strokeLinecap="round" opacity="0.8" />
        </g>
        </g>
      </svg>
    </span>
  );
};

export default RiverLoader;
