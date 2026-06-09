import type { Config } from "tailwindcss";

export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        customer: "#3b82f6",
        channel: "#a855f7",
        platform: "#10b981",
        supplier: "#f97316",
      },
    },
  },
  plugins: [],
} satisfies Config;
