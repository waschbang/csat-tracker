/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/pages/**/*.{js,jsx}",
    "./src/components/**/*.{js,jsx}",
    "./src/app/**/*.{js,jsx}"
  ],
  theme: {
    extend: {
      colors: {
        primary: "#E96A8B",
        secondary: "#7F4BE1",
        glass: "rgba(255, 255, 255, 0.07)",
        card: "rgba(17, 17, 17, 0.65)",
      },
      backdropBlur: {
        xs: "2px",
      },
      boxShadow: {
        glow: "0 0 25px rgba(233,106,139,0.3)",
        card: "0 4px 25px rgba(0,0,0,0.4)",
      },
      borderRadius: {
        glass: "18px",
      },
      animation: {
        fadeIn: "fadeIn 0.5s ease-in-out",
      },
      keyframes: {
        fadeIn: {
          "0%": { opacity: 0 },
          "100%": { opacity: 1 },
        },
      },
    },
  },
  plugins: [],
};
