import colors from 'tailwindcss/colors';
import type { Config } from "tailwindcss";

const ink = {
  50:'#f7f9fc', 100:'#eff2f8', 200:'#e0e5ee', 300:'#cbd2e0', 400:'#adb5c9',
  500:'#646d81', 600:'#484f60', 700:'#343b4a', 750:'#2b3240', 800:'#242935',
  850:'#202533', 900:'#191d27', 950:'#0e1017'
};
const brand = {
  50:'#ecf6ff',100:'#daedff',200:'#bcdcff',300:'#aac9ff',400:'#a1baff',
  500:'#6077be',600:'#374e8b',700:'#14151b',800:'#1e2942',900:'#1a2439',950:'#101627'
};
const clay = {
  ...colors.orange,50:'#fff0e9',100:'#ffe1d3',200:'#ffcfb7',300:'#ffb18a',400:'#ffa07a',
  500:'#e87344',600:'#aa4625',700:'#903918',800:'#722e19',900:'#53251a',950:'#311711'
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
        serif: ["Helios", "Inter Variable", "Arial", "sans-serif"],
        sans: ["Helios", "Inter Variable", "Arial", "sans-serif"],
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
        stone: ink,
        zinc: ink,
        slate: ink,
        gray: ink,
        amber: clay,
        cyan: brand, sky: brand, blue: brand, indigo: clay, violet: clay, purple: clay,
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
