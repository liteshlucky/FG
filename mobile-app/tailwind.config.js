/** @type {import('tailwindcss').Config} */
module.exports = {
  // NOTE: Update this to include the paths to all of your component files.
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Montserrat_400Regular', 'Montserrat', 'sans-serif'],
        montserrat: ['Montserrat_400Regular', 'Montserrat', 'sans-serif'],
        medium: ['Montserrat_500Medium', 'Montserrat', 'sans-serif'],
        semibold: ['Montserrat_600SemiBold', 'Montserrat', 'sans-serif'],
        bold: ['Montserrat_700Bold', 'Montserrat', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
