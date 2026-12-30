/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        cream: '#FAF8F5',
        linen: '#F3EFE9',
        sand: '#E6E0D6',
        ink: '#1C1917',
        muted: '#6B655E',
        terracotta: {
          DEFAULT: '#B4533C',
          dark: '#96422E',
          light: '#F6E8E4',
        },
        sage: {
          DEFAULT: '#4A5D4E',
          light: '#EBF0EC',
        },
      },
      fontFamily: {
        serif: ['Fraunces', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 8px 30px rgba(28, 25, 23, 0.05)',
        card: '0 2px 12px rgba(28, 25, 23, 0.04)',
      },
    },
  },
  plugins: [],
};
