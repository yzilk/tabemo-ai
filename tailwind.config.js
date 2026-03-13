/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        serif: ['Noto Serif JP', 'serif'],
        sans: ['Noto Sans JP', 'sans-serif'],
        mono: ['ui-monospace', 'monospace'],
      },
      colors: {
        terra: '#C4622D',
      },
    },
  },
  plugins: [],
};