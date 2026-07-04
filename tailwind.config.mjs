/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/renderer/**/*.{html,tsx,ts,jsx,js}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        bg: '#0E0E0E',
        surface: '#141414',
        elevated: '#1A1A1A',
        border: '#262626',
        'border-strong': '#333333',
        text: '#F5F5F5',
        secondary: '#A3A3A3',
        muted: '#6B6B6B',
        accent: '#FFFFFF',
        success: '#7FB77E',
        warning: '#C9A25A',
        error: '#C96A5A',
      },
      fontFamily: {
        sans: ['Inter', 'SF Pro Text', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', 'monospace'],
      },
      fontSize: {
        h1: ['20px', { lineHeight: '1.5', fontWeight: '500' }],
        h2: ['16px', { lineHeight: '1.5', fontWeight: '500' }],
        body: ['14px', { lineHeight: '1.5', fontWeight: '400' }],
        small: ['12px', { lineHeight: '1.5', fontWeight: '400' }],
        mono: ['13px', { lineHeight: '1.5', fontWeight: '400' }],
      },
      borderRadius: {
        DEFAULT: '6px',
      },
      transitionDuration: {
        DEFAULT: '120ms',
      },
    },
  },
  plugins: [],
};
