import daisyui from 'daisyui';

// Brand palette: "river stones". Mirrored in src/constants/brandColors.ts for
// antd, charts and Stripe; keep the two in sync.
// - bgColor: mist, the page ground. shell: the surface of a stone.
// - primary: moss, every action. slate: the big stones that own regions.
// - secondary (sandstone) and accentColor (lichen) are light: put txtColor on
//   them, never white. Use accentDark for lichen-toned text on light grounds.
const brand = {
  primary: '#2f4a2e',
  secondary: '#d4ccbb',
  bgColor: '#e6eae1',
  accentColor: '#d6a943',
  accentDark: '#74510f',
  txtColor: '#1d2620',
  danger: '#a1361f',
  positive: '#2f6b3a',
  slate: '#4f6457',
  pebble: '#b8b1a2',
  shell: '#f4f3ee',
  muted: '#56625a',
  riverbed: '#17201a',
};

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    fontFamily: {
      sans: ['Figtree', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      display: ['"Bricolage Grotesque"', 'Figtree', 'ui-sans-serif', 'sans-serif'],
    },
    extend: {
      colors: brand,
      transitionTimingFunction: {
        settle: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
    },
  },
  plugins: [daisyui,],
  // One light theme mapped to the brand, so leftover DaisyUI classes
  // (btn, menu, dropdown) use EcoHub's colours, not DaisyUI's defaults.
  daisyui: {
    themes: [
      {
        ecohub: {
          primary: brand.primary,
          'primary-content': '#ffffff',
          secondary: brand.secondary,
          'secondary-content': brand.txtColor,
          accent: brand.accentColor,
          'accent-content': brand.txtColor,
          neutral: brand.txtColor,
          'neutral-content': brand.bgColor,
          'base-100': brand.shell,
          'base-200': brand.bgColor,
          'base-300': brand.secondary,
          'base-content': brand.txtColor,
          info: '#2f5d6b',
          success: brand.positive,
          'success-content': '#ffffff',
          warning: brand.accentColor,
          error: brand.danger,
          'error-content': '#ffffff',
          '--rounded-box': '1.6rem',
          '--rounded-btn': '1.1rem',
          '--rounded-badge': '1rem',
        },
      },
    ],
    darkTheme: false,
  },
}
