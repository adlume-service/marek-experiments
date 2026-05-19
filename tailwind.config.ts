import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        night: "#151516",
        "night-2": "#1d1d1f",
        chartreuse: "#86ff1d",
        lemon: "#e8ff0d",
        "blue-soft": "#b8ddff",
        muted: "#b8b8b8",
        "muted-2": "#808287",
        danger: "#ff6b5f",
      },
      fontFamily: {
        figtree: ["var(--font-figtree)", "Inter", "ui-sans-serif", "system-ui", "sans-serif"],
        inter: ["var(--font-inter)", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      backgroundImage: {
        "glass": "rgba(255, 255, 255, 0.055)",
        "night-gradient": "linear-gradient(180deg, #151516 0%, #121213 100%)",
      },
      boxShadow: {
        panel: "0 22px 54px rgba(0, 0, 0, 0.28)",
        bar: "0 18px 48px rgba(0, 0, 0, 0.22)",
      },
    },
  },
  plugins: [],
};

export default config;
