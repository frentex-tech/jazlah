'use client';
import { Card, Link } from '@jazlah/ui';
import { Guard } from '@/features/customer/session';
import { cartCopy } from '@/content/cart';
import { url, type Locale } from '@/site';
import { BUTTON_QUIET } from '@/components/catalog/StatePanel';

export function CheckoutPlaceholder({ lang }: { lang: Locale }) {
  const t = cartCopy[lang].checkoutPlaceholder;
  return (
    <div className="wrap py-s40 md:py-s64">
      <Guard lang={lang}>
        {() => (
          <Card>
            <h1 className="display text-web-3xl text-brand">{t.title}</h1>
            <p className="mt-s12 text-ink-2">{t.body}</p>
            <div className="mt-s24">
              <Link href={url(lang, 'cart/')} className={BUTTON_QUIET}>
                {t.backToCart}
              </Link>
            </div>
          </Card>
        )}
      </Guard>
    </div>
  );
}
