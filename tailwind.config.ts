import colors from 'tailwindcss/colors';
import type { Config } from "tailwindcss";

const ocean = {
  ...colors.slate, 50:'#f2f8fc', 100:'#eaf3fb', 200:'#dce8f3', 300:'#c2d5e7',
  400:'#a1b8cf', 500:'#62798f', 600:'#425d78', 700:'#2a4965',
  750:'#24405e', 850:'#16344e', 800:'#1c344e', 900:'#11263e', 950:'#07172b'
};
const brand = {
  ...colors.teal, 400:'#46e6dc', 500:'#00aeb1', 600:'#007f89', 700:'#006e7b', 800:'#015567'
};
const config: Config = {
  darkMode: 'class',
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        serif: ["var(--font-sans)", "Plus Jakarta Sans", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "sans-serif"],
        sans: ["var(--font-sans)", "Plus Jakarta Sans", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "sans-serif"],
      },
      colors: {
        paper: {
          50: "#FAF9F5",
          100: "#F7F5F0",
          200: "#EFECE4",
          300: "#E3DED2",
          400: "#D4CCBF",
        },
        obsidian: {
          750: "#27272B",
          800: "#212124",
          850: "#1A1A1D",
          900: "#141416",
          950: "#0F0F10",
        },
        stone: ocean,
        zinc: ocean,
        slate: ocean,
        gray: ocean,
        amber: brand,
        teal: brand,
        terracotta: {
          50: "#FCF5F3",
          100: "#F8E5DF",
          200: "#EFC8BC",
          500: "#D9795E",
          600: "#C86D51",
          700: "#A85339",
          800: "#863C26",
        },
        charcoal: {
          600: "#52525B",
          700: "#3F3F46",
          800: "#27272A",
          900: "#18181B",
          950: "#0F0F11",
        },
        sand: {
          50: "#FDFCF9",
          100: "#F9F8F3",
          200: "#EFECE4",
          300: "#E1DBD0",
          400: "#C7BDAA",
          500: "#A89C86",
        },
      },
      boxShadow: {
        'book': '0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 10px 25px -3px rgba(0, 0, 0, 0.08), inset -2px 0 4px rgba(0, 0, 0, 0.04)',
        'book-hover': '0 12px 24px -4px rgba(0, 0, 0, 0.1), 0 25px 35px -4px rgba(0, 0, 0, 0.12), inset -2px 0 4px rgba(0, 0, 0, 0.05)',
        'editorial': '0 20px 40px -15px rgba(0, 0, 0, 0.07)',
        'tactile': '0 1px 3px rgba(0, 0, 0, 0.04), 0 6px 16px rgba(0, 0, 0, 0.06)',
        'fab': '0 16px 32px -8px rgba(24, 24, 27, 0.25)',
      },
      letterSpacing: {
        'micro': '0.15em',
        'editorial': '0.18em',
        'subtle': '-0.02em',
        'tight-heading': '-0.025em',
      }
    },
  },
  plugins: [],
};
export default config;
