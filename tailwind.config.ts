import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        canvas: "#F4F7FB",
        ink: "#0F172A",
        muted: "#64748B",
        alipay: "#1677FF",
        assassin: "#F53F3F",
        hemostasis: "#00B42A",
        "border-subtle": "#E6ECF5",
      },
    },
  },
  plugins: [],
};

export default config;
