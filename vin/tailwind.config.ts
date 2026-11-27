import type { Config } from "tailwindcss";

// Warna dibaca dari CSS variables (lihat globals.css) supaya dark mode cukup mengganti variabel.
const v = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        canvas: v("canvas"),
        surface: v("surface"),
        sunken: v("sunken"),
        ink: v("ink"),
        muted: v("muted"),
        line: v("line"),
        brand: v("brand"),
        brandink: v("brandink"),
        link: v("link"),
        good: v("good"),
        goodbg: v("goodbg"),
        mid: v("mid"),
        midbg: v("midbg"),
        bad: v("bad"),
        badbg: v("badbg"),
      },
      fontFamily: {
        sans: ["Instrument Sans", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["Bricolage Grotesque", "Instrument Sans", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      keyframes: {
        pop: {
          from: { opacity: "0", transform: "translateY(8px) scale(0.98)" },
          to: { opacity: "1", transform: "none" },
        },
      },
      animation: { pop: "pop 160ms ease-out" },
    },
  },
  plugins: [],
};

export default config;
