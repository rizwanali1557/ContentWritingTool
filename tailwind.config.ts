import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "#0A0B0F",
        surface: "#111318",
        "surface-2": "#1A1D26",
        border: "#2A2D3A",
        primary: "#6C63FF",
        "primary-glow": "rgba(108, 99, 255, 0.15)",
        accent: "#00D4AA",
        danger: "#FF4D6D",
        warning: "#FFB830",
        "text-primary": "#F0F2FF",
        "text-secondary": "#8B8FA8",
        "text-muted": "#4A4D62",
      },
      fontFamily: {
        heading: ["var(--font-sora)", "sans-serif"],
        body: ["var(--font-dm-sans)", "sans-serif"],
      },
      borderRadius: {
        card: "12px",
        input: "8px",
        button: "6px",
      },
      boxShadow: {
        glow: "0 0 40px rgba(108, 99, 255, 0.08)",
      },
    },
  },
  plugins: [],
};

export default config;
