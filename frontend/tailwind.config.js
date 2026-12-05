/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#5135D9',
          50:  '#EDEAFC',
          100: '#D6CFF9',
          200: '#B0A0F4',
          300: '#8A70EE',
          400: '#6B4FE6',
          500: '#5135D9',
          600: '#3F27B8',
          700: '#2E1C8D',
          800: '#1F1262',
          900: '#110937',
        },
        secondary: '#EDE8FF',
        background: '#FAF9FF',
        navy:    '#172033',
        success: '#22C55E',
        warning: '#F97316',
        purple: {
          light: '#EDE8FF',
          mid:   '#C4B5FD',
        },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'sans-serif'],
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.5rem',
      },
      boxShadow: {
        card:  '0 2px 16px rgba(81,53,217,0.08)',
        hover: '0 8px 32px rgba(81,53,217,0.16)',
        xl:    '0 20px 60px rgba(23,32,51,0.12)',
      },
      backgroundImage: {
        'gradient-brand': 'linear-gradient(135deg, #5135D9 0%, #7C5BF0 100%)',
        'gradient-soft':  'linear-gradient(135deg, #EDE8FF 0%, #FAF9FF 100%)',
        'gradient-hero':  'linear-gradient(135deg, #1a0e4f 0%, #5135D9 50%, #7C5BF0 100%)',
      },
      animation: {
        'fade-in':     'fadeIn 0.4s ease-out',
        'slide-up':    'slideUp 0.4s ease-out',
        'slide-right': 'slideRight 0.3s ease-out',
        'pulse-slow':  'pulse 3s cubic-bezier(0.4,0,0.6,1) infinite',
      },
      keyframes: {
        fadeIn:   { from: { opacity: 0 }, to: { opacity: 1 } },
        slideUp:  { from: { opacity: 0, transform: 'translateY(20px)' }, to: { opacity: 1, transform: 'translateY(0)' } },
        slideRight: { from: { opacity: 0, transform: 'translateX(-20px)' }, to: { opacity: 1, transform: 'translateX(0)' } },
      },
    },
  },
  plugins: [],
};
