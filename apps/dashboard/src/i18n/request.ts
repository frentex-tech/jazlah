import { hasLocale } from 'next-intl';
import { getRequestConfig } from 'next-intl/server';
import { routing } from './routing';

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;
  // Business time is Riyadh time on the server and in every browser, so a page renders the same in both (QA U-6).
  return { locale, timeZone: 'Asia/Riyadh', messages: (await import(`../../messages/${locale}.json`)).default };
});
