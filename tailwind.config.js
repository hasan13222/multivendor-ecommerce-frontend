import daisyui from 'daisyui';

// Brand palette. Mirrored in src/constants/brandColors.ts for antd, charts
// and Stripe; keep the two in sync. Pink (secondary) and amber (accent) are light colours:
// put txtColor on them, never white. Use accentDark for amber text on light
// backgrounds and danger for error text.
const brand = {
  primary: '#622ce0',
  secondary: '#ed848a',
  bgColor: '#f2eefc',
  accentColor: '#e6a356',
  accentDark: '#94500f',
  txtColor: '#060311',
  danger: '#b42318',
  positive: '#15803d',
};

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    fontFamily: {
      inter: ['Inter', 'sans-serif'],
    },
    extend: {
      colors: brand,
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
          'base-100': '#ffffff',
          'base-200': brand.bgColor,
          'base-300': '#e2daf7',
          'base-content': brand.txtColor,
          info: '#1d4ed8',
          success: '#15803d',
          'success-content': '#ffffff',
          warning: brand.accentColor,
          error: brand.danger,
          'error-content': '#ffffff',
        },
      },
    ],
    darkTheme: false,
  },
}
