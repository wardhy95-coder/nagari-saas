import type { Config } from "tailwindcss";
import defaultTheme from "tailwindcss/defaultTheme";

/**
 * Palet Nagari SaaS (3 warna + netral):
 *  1. Indigo/Navy  -> brand-*, navy-*   (aksi utama, teks, identitas)
 *  2. Emerald      -> emerald-*         (bawaan Tailwind; sukses/aktif/aksen nagari)
 *  3. Amber        -> amber-*           (bawaan Tailwind; sorotan/menunggu/peringatan)
 * Netral: canvas (latar) + putih (kartu). Merah hanya untuk error/hapus.
 *
 * Token semantik shadcn (primary, secondary, muted, dst.) dipetakan ke
 * variabel CSS di globals.css agar komponen di components/ui ikut berubah.
 */
const withAlpha = (variable: string) => `rgb(var(${variable}) / <alpha-value>)`;

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // --- Warna merek ---
        brand: {
          50: "#F1EEFF",
          100: "#E3DDFF",
          200: "#C7BBFF",
          300: "#A794FF",
          400: "#7F63FF",
          500: "#4318FF",
          600: "#3311DB",
          700: "#2A0DB8",
          800: "#210A94",
          900: "#190770",
        },
        navy: {
          DEFAULT: "#1B2559",
          900: "#111C44",
          700: "#2B3674",
          500: "#707EAE",
          300: "#A3AED0",
          200: "#E0E5F2",
          100: "#E9EDF7",
        },
        canvas: "#F4F7FE",

        // --- Token semantik shadcn ---
        background: withAlpha("--background"),
        foreground: withAlpha("--foreground"),
        border: withAlpha("--border"),
        input: withAlpha("--input"),
        ring: withAlpha("--ring"),
        primary: {
          DEFAULT: withAlpha("--primary"),
          foreground: withAlpha("--primary-foreground"),
        },
        secondary: {
          DEFAULT: withAlpha("--secondary"),
          foreground: withAlpha("--secondary-foreground"),
        },
        destructive: {
          DEFAULT: withAlpha("--destructive"),
          foreground: withAlpha("--destructive-foreground"),
        },
        muted: {
          DEFAULT: withAlpha("--muted"),
          foreground: withAlpha("--muted-foreground"),
        },
        accent: {
          DEFAULT: withAlpha("--accent"),
          foreground: withAlpha("--accent-foreground"),
        },
        popover: {
          DEFAULT: withAlpha("--popover"),
          foreground: withAlpha("--popover-foreground"),
        },
        card: {
          DEFAULT: withAlpha("--card"),
          foreground: withAlpha("--card-foreground"),
        },
      },
      fontFamily: {
        sans: ["var(--font-jakarta)", ...defaultTheme.fontFamily.sans],
      },
      borderRadius: {
        card: "20px",
      },
      boxShadow: {
        soft: "0 4px 20px -4px rgba(112, 144, 176, 0.12)",
        "soft-lg": "0 18px 40px -12px rgba(112, 144, 176, 0.2)",
      },
    },
  },
  plugins: [],
};

export default config;
