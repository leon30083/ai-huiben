/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#e8f1ff',
          100: '#d2e3ff',
          200: '#a6c6ff',
          300: '#7aa9ff',
          400: '#4d8cff',
          500: '#206fff',
          600: '#0a55db',
          700: '#0841a5',
          800: '#062e6f',
          900: '#041a38'
        }
      }
    }
  },
  plugins: []
}