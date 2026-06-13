import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        ink: "#17212b",
        campus: "#0f766e",
        coral: "#e85d4f",
        amberline: "#f3b23c"
      },
      boxShadow: {
        soft: "0 14px 40px rgba(23,33,43,.10)"
      }
    }
  },
  plugins: []
};

export default config;
