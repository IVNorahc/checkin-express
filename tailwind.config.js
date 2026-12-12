/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        // Palette Check-in Express — bg-brand, text-brand-light, bg-brand-bg…
        brand: {
          DEFAULT: "#1e3a8a",
          light: "#4a90d9",
          bg: "#e8f4fd",
        },
      },
    },
  },
  plugins: [],
}
