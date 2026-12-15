/** @type {import('tailwindcss').Config} */

// Toutes les valeurs viennent des variables de src/styles/tokens.css.
const color = (name) => `rgb(var(--color-${name}) / <alpha-value>)`

export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: color("primary"),
          dark: color("primary-dark"),
          light: color("primary-light"),
          soft: color("primary-soft"),
          deep: color("primary-deep"),
          fg: color("on-primary"),
        },
        canvas: color("canvas"),
        surface: {
          DEFAULT: color("surface"),
          muted: color("surface-muted"),
        },
        line: {
          DEFAULT: color("line"),
          strong: color("line-strong"),
        },
        ink: color("ink"),
        muted: color("muted"),
        subtle: color("subtle"),
        success: { DEFAULT: color("success"), soft: color("success-soft") },
        warning: { DEFAULT: color("warning"), soft: color("warning-soft") },
        danger: { DEFAULT: color("danger"), soft: color("danger-soft") },
        info: { DEFAULT: color("info"), soft: color("info-soft") },
        disabled: { DEFAULT: color("disabled"), fg: color("disabled-fg") },
      },

      // Anneau de focus par défaut = primaire (sinon Tailwind injecte son bleu)
      ringColor: { DEFAULT: "rgb(var(--color-primary) / 0.45)" },
      ringOffsetColor: { DEFAULT: "rgb(var(--color-surface))" },

      fontFamily: {
        sans: ["var(--font-sans)"],
        display: ["var(--font-display)"],
      },

      // Échelle typographique : text-display, text-h1 … text-caption
      fontSize: {
        display: ["clamp(2.25rem, 1.5rem + 3vw, 3.5rem)", { lineHeight: "1.08", letterSpacing: "-0.03em", fontWeight: "800" }],
        h1: ["1.875rem", { lineHeight: "2.25rem", letterSpacing: "-0.02em", fontWeight: "700" }],
        h2: ["1.5rem", { lineHeight: "2rem", letterSpacing: "-0.015em", fontWeight: "700" }],
        h3: ["1.25rem", { lineHeight: "1.75rem", letterSpacing: "-0.01em", fontWeight: "600" }],
        h4: ["1.0625rem", { lineHeight: "1.5rem", letterSpacing: "-0.005em", fontWeight: "600" }],
        "body-lg": ["1.125rem", { lineHeight: "1.75rem" }],
        body: ["1rem", { lineHeight: "1.625rem" }],
        "body-sm": ["0.875rem", { lineHeight: "1.375rem" }],
        caption: ["0.75rem", { lineHeight: "1.125rem", letterSpacing: "0.01em" }],
        overline: ["0.6875rem", { lineHeight: "1rem", letterSpacing: "0.08em", fontWeight: "600" }],
      },

      borderRadius: {
        control: "var(--radius-control)",
        card: "var(--radius-card)",
        modal: "var(--radius-modal)",
      },

      // Les ombres standard sont redéfinies pour être teintées encre
      boxShadow: {
        xs: "var(--shadow-xs)",
        sm: "var(--shadow-sm)",
        DEFAULT: "var(--shadow-sm)",
        md: "var(--shadow-md)",
        lg: "var(--shadow-lg)",
        xl: "var(--shadow-xl)",
        "2xl": "var(--shadow-xl)",
        primary: "var(--shadow-primary)",
      },

      transitionTimingFunction: { smooth: "var(--ease-smooth)" },
      transitionDuration: {
        fast: "var(--duration-fast)",
        base: "var(--duration-base)",
        slow: "var(--duration-slow)",
      },

      keyframes: {
        "fade-in": { from: { opacity: "0" }, to: { opacity: "1" } },
        "slide-up": { from: { opacity: "0", transform: "translateY(8px)" }, to: { opacity: "1", transform: "translateY(0)" } },
        "scale-in": { from: { opacity: "0", transform: "scale(0.96)" }, to: { opacity: "1", transform: "scale(1)" } },
        shimmer: { from: { backgroundPosition: "-200% 0" }, to: { backgroundPosition: "200% 0" } },
        float: { "0%, 100%": { transform: "translate3d(0, 0, 0)" }, "50%": { transform: "translate3d(0, -14px, 0)" } },
        scanline: { "0%": { transform: "translateY(-100%)" }, "100%": { transform: "translateY(300%)" } },
        drift: {
          "0%, 100%": { transform: "translate3d(0, 0, 0) rotate(0deg) scale(1)" },
          "33%": { transform: "translate3d(18px, -12px, 0) rotate(4deg) scale(1.03)" },
          "66%": { transform: "translate3d(-14px, 10px, 0) rotate(-3deg) scale(0.98)" },
        },
        glow: { "0%, 100%": { opacity: "0.55" }, "50%": { opacity: "1" } },
        sheen: { "0%": { transform: "translateX(-120%) skewX(-18deg)" }, "100%": { transform: "translateX(320%) skewX(-18deg)" } },
      },
      animation: {
        "fade-in": "fade-in var(--duration-base) var(--ease-smooth) both",
        "slide-up": "slide-up var(--duration-slow) var(--ease-smooth) both",
        "scale-in": "scale-in var(--duration-base) var(--ease-smooth) both",
        shimmer: "shimmer 1.6s linear infinite",
        float: "float 8s ease-in-out infinite",
        scanline: "scanline 1.6s ease-in-out infinite",
        drift: "drift 28s ease-in-out infinite",
        glow: "glow 7s ease-in-out infinite",
        sheen: "sheen 9s ease-in-out infinite",
      },
    },
  },
  // hover: seulement sur les appareils qui survolent vraiment (pas d'état collé au tactile)
  future: { hoverOnlyWhenSupported: true },
  plugins: [],
}
