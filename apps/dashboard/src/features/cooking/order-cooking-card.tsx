'use client';

import { useLocale, useTranslations } from 'next-intl';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { STATUS_TONE } from '@/features/kitchen-board/types';
import { riyadhClock } from '@/features/kitchens/time';
import { useCan } from '@/features/staff/me-context';
import { Link } from '@/i18n/navigation';
import { dayOf, riyadhToday } from '@/lib/date';
import type { AdminCookingJob } from './types';

/**
 * KIT-DSH-1: «الطبخ» on the admin order (kitchens contract §5.6, the §5.7 job; no Figma frame, a side card like «المندوب»):
 * the job's status, kitchen, dishes, due time (Riyadh) and Jazlah's meat driver, with a way to the job's day on «مهام الطبخ».
 */
export function OrderCookingCard({ job, className }: { job: AdminCookingJob; className: string }) {
  const t = useTranslations('kitchens.orderCard');
  const tc = useTranslations('kitchens.cooking');
  const locale = useLocale();
  const lang = locale === 'en' ? 'en' : 'ar';
  const canCook = useCan('kitchens'); // «مهام الطبخ» is the kitchens area's
  const row = 'flex items-start justify-between gap-s12 text-body-m';
  return (
    <section className={className} aria-labelledby="cooking-title">
      <div className="flex items-center justify-between gap-s12">
        <h2 id="cooking-title" className="text-h3 text-ink">{t('title')}</h2>
        <Badge type={STATUS_TONE[job.status]}>{tc(`statuses.${job.status}`)}</Badge>
      </div>
      <dl className="flex flex-col gap-s16">
        <div className={row}>
          <dt className="text-ink-2">{tc('cols.kitchen')}</dt>
          <dd className={job.kitchen ? 'text-end text-ink' : 'text-end text-danger'}>{job.kitchen ? job.kitchen.name[lang] : tc('unassignedKitchen')}</dd>
        </div>
        <div className={row}>
          <dt className="text-ink-2">{t('dishes')}</dt>
          <dd className="flex flex-col items-end text-ink">
            {job.items.map((i, n) => (
              <span key={`${i.dish.id}-${n}`}>{i.dish.name[lang]} <bdi dir="ltr">× {i.quantity}</bdi> · {tc('people', { count: i.servings })}</span>
            ))}
          </dd>
        </div>
        <div className={row}>
          <dt className="text-ink-2">{tc('cols.due')}</dt>
          <dd className="text-end text-ink">{dayOf(job.dueAt, locale)} · {riyadhClock(job.dueAt, locale)}</dd>
        </div>
        {job.meatCourier && (
          <div className={row}>
            <dt className="text-ink-2">{t('meatCourier')}</dt>
            <dd className="text-end text-ink">
              {job.meatCourier.name} ·{' '}
              <a href={`tel:${job.meatCourier.phone}`} className="underline-offset-2 hover:underline"><bdi dir="ltr">{job.meatCourier.phone}</bdi></a>
            </dd>
          </div>
        )}
      </dl>
      {canCook && <Link href={`/admin/cooking?date=${riyadhToday(new Date(job.dueAt))}`} className={buttonVariants({ variant: 'secondary', size: 'S' })}>{t('open')}</Link>}
    </section>
  );
}
