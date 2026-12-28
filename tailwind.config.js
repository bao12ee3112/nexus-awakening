/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#0B0F19',
        surface: '#111827',
        'surface-elevated': '#161F33',
        hud: {
          cyan: '#00F0FF',
          violet: '#8B5CF6',
          gold: '#F59E0B',
          crimson: '#EF4444',
          emerald: '#10B981',
        },
      },
      fontFamily: {
        sans: ['"Be Vietnam Pro"', 'system-ui', 'sans-serif'],
        display: ['"Space Grotesk"', '"Be Vietnam Pro"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        'hud-cyan': '0 0 24px -6px rgba(0, 240, 255, 0.25)',
        'hud-violet': '0 0 24px -6px rgba(139, 92, 246, 0.28)',
        'hud-gold': '0 0 28px -6px rgba(245, 158, 11, 0.35)',
        'hud-crimson': '0 0 24px -6px rgba(239, 68, 68, 0.3)',
      },
    },
  },
  plugins: [],
};
