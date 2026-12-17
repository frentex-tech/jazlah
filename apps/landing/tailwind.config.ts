import type { Config } from 'tailwindcss';
import preset from '../../packages/config/tailwind-preset';

import customer from '../../packages/config/customer.json';
import { landingColors } from '../../packages/config/themes';

export default {
  theme: { extend: { ...customer, colors: landingColors } },
  presets: [preset],
  content: ['./src/**/*.{ts,tsx}'],
} satisfies Config;
