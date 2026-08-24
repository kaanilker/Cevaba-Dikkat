import colors from 'tailwindcss/colors'

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#102234',
        navy: '#163a59',
        mist: '#edf4f7',
        teal: { ...colors.teal, DEFAULT: '#147d7c' },
        amber: { ...colors.amber, DEFAULT: '#dd9c3c' },
      },
      boxShadow: { panel: '0 12px 36px rgba(16, 34, 52, .08)' },
    },
  },
  plugins: [],
}
