/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: [
    "./app/**/*.{ts,tsx}",
    "./frontend/src/**/*.{ts,tsx}",
    "./server/**/*.{ts,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        ink: "#16204a",
        mist: "#f4f5fb",
        brand: {
          50: "#fff4f0",
          100: "#ffe5dc",
          200: "#ffc9b8",
          300: "#ffa48c",
          400: "#ff7a58",
          500: "#ff5a36",
          600: "#d83a17",
          700: "#b42e10",
          800: "#8f2710",
          900: "#752412",
          950: "#40100a"
        },
        slate: {
          50: "#f6f7fb",
          100: "#eceef6",
          200: "#dcdfec",
          300: "#bfc4d9",
          400: "#8e95b4",
          500: "#646b8c",
          600: "#4a5173",
          700: "#363c5c",
          800: "#252b4a",
          900: "#1a2040",
          950: "#10142c"
        }
      },
      fontFamily: {
        sans: ["var(--font-body)", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "var(--font-body)", "ui-sans-serif", "sans-serif"]
      },
      boxShadow: {
        soft: "0 10px 30px rgba(22, 32, 74, 0.10)"
      }
    }
  },
  plugins: []
};
