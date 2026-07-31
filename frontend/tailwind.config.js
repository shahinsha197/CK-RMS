/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f2f8f5',
          100: '#e1f0e9',
          200: '#c3e1d3',
          300: '#94cbba',
          400: '#5dac9a',
          500: '#1b4d3e', // Primary Deep Forest Green from Logo
          600: '#153f33',
          700: '#11332a',
          800: '#0e2922',
          900: '#0a1f1a',
          gold: '#d4af37', // Logo Gold Accent
          goldHover: '#b89628',
        },
        darkbg: {
          900: '#0f172a',
          800: '#1e293b',
          700: '#334155',
        }
      },
    },
  },
  plugins: [],
}
