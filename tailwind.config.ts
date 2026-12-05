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
        // Palette tokens (see docs/UI_UX_SPECIFICATION.md §A.2)
        "lab-black": "#0B0F17",
        "deep-navy": "#131B2A",
        "electric-blue": "#5685FF",
        "signal-mint": "#37D6B0",
        "cloud-white": "#F1F5FC",
        muted: "#8A97AD",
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
