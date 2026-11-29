import { defineRouting } from 'next-intl/routing';

export const routing = defineRouting({
  locales: ['ar', 'en'],
  defaultLocale: 'ar',
  localePrefix: 'as-needed',
  // Everyone starts in Arabic whatever the browser says; English is chosen with the top-bar switch (src/middleware.ts keeps it).
  localeDetection: false,
});

export type Locale = (typeof routing.locales)[number];
