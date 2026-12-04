import type { Config } from "tailwindcss";

export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: "#002349",
          900: "#001830",
          800: "#002349",
          700: "#0B3463",
          600: "#1A4778",
          100: "#E5EAF1",
          50: "#F3F5F9",
        },
        gold: {
          DEFAULT: "#957C3D",
          700: "#7A6431",
          600: "#957C3D",
          300: "#CDBB8E",
          100: "#F3EEE1",
          50: "#FAF7F0",
        },
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"],
      },
    },
  },
  plugins: [],
} satisfies Config;
