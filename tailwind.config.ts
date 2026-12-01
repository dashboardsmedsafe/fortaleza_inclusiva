import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      // Elevação em 3 níveis (ver docs/ui-core/UI_PATTERNS.md, "Elevação"): card / destaque-popover / modal. `shadow-sm` continua sendo o nível 0.
      boxShadow: {
        'elev-1': '0 12px 36px rgba(24, 64, 110, 0.07)',
        'elev-2': '0 16px 40px rgba(24, 64, 110, 0.12)',
        'elev-3': '0 32px 90px -36px rgba(27, 58, 107, 0.4)',
      },
      colors: {
        base: '#f5f8ff',
        card: '#ffffff',
        surface: '#eef2fa',
        border: '#d0daf0',
        accent: {
          DEFAULT: '#2DBE7A',
          hover: '#25a86a',
          muted: '#2DBE7A20',
        },
        navy: {
          DEFAULT: '#1B3A6B',
          light: '#244d8f',
          muted: '#1B3A6B20',
        },
        purple: {
          DEFAULT: '#8b5cf6',
          muted: '#8b5cf620',
        },
        emerald: {
          DEFAULT: '#10b981',
          muted: '#10b98120',
        },
        amber: {
          DEFAULT: '#f59e0b',
          muted: '#f59e0b20',
        },
        pink: {
          DEFAULT: '#e8197e',
          muted: '#e8197e20',
        },
      },
      // Raio padrão (2026-10-07): máximo 6px. Card/painel/modal = lg (6), botão/input = md (4), badge/chip/pill = sm (4); círculos usam rounded-full.
      borderRadius: {
        sm: '4px',
        DEFAULT: '2px',
        md: '4px',
        lg: '6px',
        xl: '6px',
        '2xl': '6px',
        '3xl': '6px',
      },
      fontFamily: {
        sans: ['Roboto', 'system-ui', 'sans-serif'],
        display: ['Roboto', 'system-ui', 'sans-serif'],
        mono: ['Roboto Mono', 'monospace'],
      },
      animation: {
        'fade-in': 'fadeIn 0.3s ease-out',
        'slide-up': 'slideUp 0.4s ease-out',
        'pulse-slow': 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        shimmer: 'shimmer 1.5s infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
    },
  },
  plugins: [],
}

export default config
