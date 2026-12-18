/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#142B4A',
          50: '#EEF3F9',
          100: '#D6E2F0',
          600: '#1D3E6A',
          700: '#142B4A',
          800: '#0F2038',
          900: '#091526',
        },
        skyaccent: {
          DEFAULT: '#4F9CF9',
          50: '#EBF4FF',
          100: '#D6E8FE',
          500: '#4F9CF9',
          600: '#2E82EA',
        },
        campusbg: '#F7F9FC',
        mint: {
          DEFAULT: '#27AE60',
          50: '#EAFAF1',
          100: '#D1F4DF',
          600: '#27AE60',
          700: '#1E8E4E',
        },
        charcoal: {
          DEFAULT: '#1E293B',
          muted: '#526075',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 4px 20px -2px rgba(20, 43, 74, 0.06), 0 2px 8px -2px rgba(20, 43, 74, 0.04)',
        card: '0 10px 30px -5px rgba(20, 43, 74, 0.08)',
        elevated: '0 20px 40px -12px rgba(20, 43, 74, 0.14)',
      },
    },
  },
  plugins: [],
};
