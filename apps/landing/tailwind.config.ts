import plugin from 'tailwindcss/plugin';
import type { Config } from 'tailwindcss';
import preset from '../../packages/config/tailwind-preset';

import customer from '../../packages/config/customer.json';
import { landingColors, theme, themes } from '../../packages/config/themes';

export default {
  theme: { extend: { ...customer, colors: landingColors } },
  presets: [preset],
  plugins: [
    plugin(({ addBase }) => {
      // The previous design applied the display face only to explicit .display elements.
      if (theme.displayFont === themes.previous.displayFont) return;
      addBase({
        'h1, h2, h3, h4, h5, h6, h2.font-medium, h3.font-medium': {
          fontFamily: preset.theme.fontFamily.display.join(', '),
          fontWeight: '700',
        },
      });
    }),
  ],
  content: ['./src/**/*.{ts,tsx}', '../../packages/ui/**/*.{ts,tsx}'],
} satisfies Config;
