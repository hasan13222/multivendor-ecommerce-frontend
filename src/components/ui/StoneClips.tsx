// Organic stone silhouettes for large images, used through the `.clip-stone-*`
// classes. Rendered once by the layout; invisible and ignored by assistive tech.
const StoneClips = () => (
  <svg width="0" height="0" aria-hidden="true" focusable="false" className="absolute">
    <defs>
      <clipPath id="stone-1" clipPathUnits="objectBoundingBox">
        <path d="M0.08,0.32 C0.13,0.1 0.38,0.01 0.6,0.03 C0.84,0.05 0.99,0.2 0.98,0.46 C0.97,0.72 0.86,0.93 0.58,0.97 C0.3,1.01 0.06,0.9 0.02,0.66 C-0.01,0.52 0.04,0.42 0.08,0.32 Z" />
      </clipPath>
      <clipPath id="stone-2" clipPathUnits="objectBoundingBox">
        <path d="M0.04,0.5 C0.02,0.24 0.2,0.04 0.47,0.02 C0.72,0 0.95,0.12 0.98,0.38 C1.01,0.62 0.9,0.86 0.66,0.95 C0.42,1.03 0.14,0.94 0.06,0.74 C0.03,0.66 0.04,0.58 0.04,0.5 Z" />
      </clipPath>
      <clipPath id="stone-3" clipPathUnits="objectBoundingBox">
        <path d="M0.12,0.18 C0.3,0.02 0.62,-0.01 0.82,0.1 C0.99,0.2 1,0.48 0.94,0.7 C0.87,0.92 0.62,1 0.4,0.98 C0.16,0.96 0,0.8 0.01,0.55 C0.02,0.38 0.05,0.26 0.12,0.18 Z" />
      </clipPath>
    </defs>
  </svg>
);

export default StoneClips;
