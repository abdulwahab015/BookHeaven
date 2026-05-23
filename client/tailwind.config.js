/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: '#0f172a', // Slate 900 (Deep, professional dark for nav and text)
        background: '#f9fafb', // Gray 50 (Clean, light background)
        accent: '#2563eb', // Blue 600 (Classic, trustworthy link/highlight color)
        teal: '#0ea5e9', // Sky 500 (Alternative accent)
      },
      fontFamily: {
        serif: ['Merriweather', 'Playfair Display', 'serif'],
        sans: ['Inter', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
