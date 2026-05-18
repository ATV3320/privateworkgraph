import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#07110f",
        moss: "#23483d",
        mint: "#b7f7d4",
        bone: "#f4efe4",
        clay: "#d88d5b",
      },
      boxShadow: {
        brutal: "8px 8px 0 #07110f",
      },
    },
  },
  plugins: [],
};

export default config;
