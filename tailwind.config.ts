import colors from 'tailwindcss/colors';
import type { Config } from "tailwindcss";

const ink = {
  50:'#faf8f1', 100:'#f4f0e6', 200:'#e7e1d3', 300:'#d7cfbd', 400:'#bdb5a5',
  500:'#766f62', 600:'#59584e', 700:'#46483d', 750:'#383c32', 800:'#30352d',
  850:'#2b342b', 900:'#222820', 950:'#151a16'
};
const brand = {
  50:'#eff5ec',100:'#dcebdd',200:'#bed8c3',300:'#9dccad',400:'#9ed6b6',
  500:'#4c9676',600:'#30694f',700:'#23513e',800:'#183e32',900:'#14342b',950:'#0e291f'
};
const clay = {
  ...colors.orange,50:'#fbf0e4',100:'#f7e3cc',200:'#eed0aa',300:'#e9b987',400:'#e3ad79',
  500:'#c58650',600:'#a25b31',700:'#874320',800:'#703a21',900:'#522f1d',950:'#352015'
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
      // A restrained typographic scale, shared by every view.
      fontWeight: {
        medium: '450',
        semibold: '450',
        bold: '450',
        extrabold: '450',
        black: '450',
      },
      fontFamily: {
        serif: ["Inter Variable", "Arial", "sans-serif"],
        sans: ["Inter Variable", "Arial", "sans-serif"],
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
