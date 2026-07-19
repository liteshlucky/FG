/** @type {import('tailwindcss').Config} */
module.exports = {
  // NOTE: Update this to include the paths to all of your component files.
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      fontFamily: {
        sans: ['WorkSans_400Regular', 'Work Sans', 'sans-serif'],
        worksans: ['WorkSans_400Regular', 'Work Sans', 'sans-serif'],
        medium: ['WorkSans_500Medium', 'Work Sans', 'sans-serif'],
        semibold: ['WorkSans_600SemiBold', 'Work Sans', 'sans-serif'],
        bold: ['WorkSans_700Bold', 'Work Sans', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
