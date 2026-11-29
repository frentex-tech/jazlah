'use client';

import { useLocale, useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { usePathname, useRouter } from '@/i18n/navigation';

/** Same page in the other language. next-intl's router also writes NEXT_LOCALE, which the middleware honours. */
export function LocaleSwitch() {
  const t = useTranslations('localeSwitch');
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const other = locale === 'ar' ? 'en' : 'ar';
  return (
    <Button
      variant="ghost"
      size="S"
      className="h-10"
      lang={other}
      aria-label={t('aria')}
      onClick={() => router.replace(`${pathname}${window.location.search}`, { locale: other })}
    >
      {t('label')}
    </Button>
  );
}
