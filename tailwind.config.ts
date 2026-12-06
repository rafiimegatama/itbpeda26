import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Palette tokens are CSS-variable driven so they flip with the theme
        // (dark default, light via :root[data-theme="light"]). See globals.css.
        "lab-black": "var(--background)",
        "deep-navy": "var(--surface)",
        "electric-blue": "var(--accent)",
        "signal-mint": "var(--positive)",
        "cloud-white": "var(--foreground)",
        muted: "var(--muted)",
        amber: "#F5B544",
        danger: "#F2566B",
        // Semantic aliases driven by CSS variables
        background: "var(--background)",
        surface: "var(--surface)",
        border: "var(--border)",
        foreground: "var(--foreground)",
        accent: "var(--accent)",
        positive: "var(--positive)",
      },
      borderRadius: {
        xl: "0.875rem",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "Inter", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
    },
  },
  plugins: [],
};

export default config;
