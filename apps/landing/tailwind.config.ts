import type { Config } from 'tailwindcss';
import preset from '../../packages/config/tailwind-preset';

import customer from '../../packages/config/customer.json';
export default {
  theme: { extend: customer },
  presets: [preset],
  content: ['./src/**/*.{ts,tsx}'],
} satisfies Config;
