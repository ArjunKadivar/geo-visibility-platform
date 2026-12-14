import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#0B0E11",
        panel: "#12171B",
        hairline: "#232B30",
        signal: {
          DEFAULT: "#4C8DFF",
          dim: "#2F5FBF",
        },
        alert: {
          DEFAULT: "#E8985A",
          dim: "#8A5C36",
        },
        accent: "#4C8DFF",
        good: "#4C8DFF",
        ink2: "#8B9A98",
        paper: "#E7EDEC",
      },
      fontFamily: {
        sans: ["var(--font-grotesk)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
    },
  },
  plugins: [],
};

export default config;
