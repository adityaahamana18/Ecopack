/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        eco: {
          50: '#f0fdf4',
          700: '#15803d',
          900: '#14532d',
        },
      },
    },
  },
  plugins: [],
};
