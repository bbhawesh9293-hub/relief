/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#e6edf7',
          100: '#c6d5ea',
          200: '#9bb4d6',
          300: '#6d8fbe',
          400: '#4870a3',
          500: '#335a89',
          600: '#26466e',
          700: '#1d3555',
          800: '#152742',
          900: '#101b2e',
          950: '#0b1220',
        },
        cyan: {
          DEFAULT: '#22d3ee',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
};
