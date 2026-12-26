import type { Config } from 'tailwindcss';
import preset from '../../packages/config/tailwind-preset';
import { dashboardColors } from '../../packages/config/themes';

const dashboardSemantic = {
  background: dashboardColors.bg,
  card: dashboardColors.paper,
  popover: dashboardColors.paper,
  primary: dashboardColors.ember,
  'primary-foreground': dashboardColors.paper,
  secondary: dashboardColors.sand,
  accent: dashboardColors.sand,
  'muted-foreground': dashboardColors.muted,
  'destructive-foreground': dashboardColors.paper,
  border: dashboardColors.line,
  input: dashboardColors.line,
  ring: dashboardColors.ember,
};

export default {
  presets: [preset],
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ...dashboardSemantic,
        ...dashboardColors,
      },
      fontFamily: {
        body: ['var(--font-body)', 'sans-serif'],
        display: ['var(--font-display)', 'sans-serif'],
      },
      borderRadius: {
        sm: '4px',
        md: '6px',
        lg: '8px',
        pill: '999px',
      },
      boxShadow: {
        card: 'none',
        float: '0 8px 24px -8px rgba(42,18,21,0.16), 0 2px 6px -1px rgba(42,18,21,0.08)',
      },
      keyframes: {
        'overlay-in': { from: { opacity: '0' }, to: { opacity: '1' } },
        'overlay-out': { from: { opacity: '1' }, to: { opacity: '0' } },
        'drawer-in-ltr': { from: { transform: 'translateX(-100%)' }, to: { transform: 'translateX(0)' } },
        'drawer-out-ltr': { from: { transform: 'translateX(0)' }, to: { transform: 'translateX(-100%)' } },
        'drawer-in-rtl': { from: { transform: 'translateX(100%)' }, to: { transform: 'translateX(0)' } },
        'drawer-out-rtl': { from: { transform: 'translateX(0)' }, to: { transform: 'translateX(100%)' } },
      },
      animation: {
        'overlay-in': 'overlay-in 180ms ease-out forwards',
        'overlay-out': 'overlay-out 150ms ease-in forwards',
        'drawer-in-ltr': 'drawer-in-ltr 180ms ease-out forwards',
        'drawer-out-ltr': 'drawer-out-ltr 150ms ease-in forwards',
        'drawer-in-rtl': 'drawer-in-rtl 180ms ease-out forwards',
        'drawer-out-rtl': 'drawer-out-rtl 150ms ease-in forwards',
      },
    },
  },
} satisfies Config;
