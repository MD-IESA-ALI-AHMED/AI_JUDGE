/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      // Channels live in index.css so the dark theme can swap them
      colors: {
        for: "#1f45e8",
        against: "#c4470f",
        night: "#17151d",
        ...Object.fromEntries(
        ["ink", "soft", "paper", "surface", "tint", "rule", "pro", "opp"].map((c) => [c, `rgb(var(--${c}) / <alpha-value>)`])
      ),
      },
      fontFamily: { sans: ['"Inter Tight Variable"', "system-ui", "sans-serif"] },
    },
  },
};
