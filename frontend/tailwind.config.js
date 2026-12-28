/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      // Channels live in index.css so the dark theme can swap them
      colors: Object.fromEntries(
        ["ink", "soft", "paper", "pad", "rule", "pro", "opp"].map((c) => [c, `rgb(var(--${c}) / <alpha-value>)`])
      ),
      fontFamily: {
        sans: ['"Schibsted Grotesk Variable"', "system-ui", "sans-serif"],
        hand: ['"Shantell Sans Variable"', "cursive"],
      },
    },
  },
};
