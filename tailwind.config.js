/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      // Charte « premium hôtelière » Check-in Express
      colors: {
        cream: "#F3EEE3",          // fond principal
        "cream-dark": "#E5DFD5",   // bordures, séparateurs
        ink: "#111111",            // texte principal, sidebar
        muted: "#6B6560",          // texte secondaire
        burnt: "#D9541E",          // accent / CTA
        "burnt-dark": "#C14A1A",   // survol des CTA
        "burnt-light": "#D9541E1A", // fond léger orange (10 %)
        success: "#2D6A4F",
        danger: "#C1121F",
      },
      // Anneau de focus par défaut (Tailwind utilise un bleu sinon)
      ringColor: {
        DEFAULT: "#D9541E80",
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"],
      },
    },
  },
  plugins: [],
}
