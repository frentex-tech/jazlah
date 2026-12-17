import plugin from 'tailwindcss/plugin';
import type { Config } from 'tailwindcss';
import preset from '../../packages/config/tailwind-preset';

import customer from '../../packages/config/customer.json';
import { themeRules, themeTokens } from '../../packages/config/themes';
export default {
  plugins: [plugin(({ addBase }) => addBase(themeRules))],
  theme: { extend: { ...customer, ...themeTokens } },
  presets: [preset],
  content: ['./src/**/*.{ts,tsx}'],
} satisfies Config;
