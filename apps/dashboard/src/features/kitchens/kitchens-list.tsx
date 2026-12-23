'use client';

import { CaretLeft, CookingPot } from '@phosphor-icons/react';
import { useTranslations } from 'next-intl';
import { PageHeader } from '@/components/shell/page-header';
import { Button, buttonVariants } from '@/components/ui/button';
import { StateCard } from '@/components/ui/state-card';
import { Link } from '@/i18n/navigation';

/**
 * KIT-DSH-1: «المطابخ» (131:77292; states 131:77428 loading, 131:77499 empty, 131:77583 error, 131:77658 denied).
 * Scaffold: the kitchens contract is not locked, so the data areas show «قريبًا». Empty: kitchens.empty (cooking-pot,
 * action «إضافة مطبخ»); error and denied: the shared state.* strings, as the charity list does.
 */
export function KitchensList() {
  const t = useTranslations('kitchens');
  const ts = useTranslations('state.soon');
  return (
    <>
      <PageHeader
        breadcrumb={t('breadcrumb')}
        title={t('title')}
        actions={
          <>
            <Link href="/admin/kitchens/new" className={buttonVariants()}>{t('new')}</Link>
            <Button variant="secondary" disabled>{t('export')}</Button>
          </>
        }
      />
      <section aria-label={t('today.title')} className="flex w-full items-center gap-s12 rounded-md border border-line bg-paper px-s16 py-s12">
        <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-pill bg-sand text-ink-2">
          <CookingPot size={20} />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-s4">
          <h2 className="text-label-m text-ink">{t('today.title')}</h2>
          {/* KIT-DSH-1: wire to the kitchens contract (today.tasks + today.unassigned) */}
          <p className="text-caption text-ink-2">{ts('title')}</p>
        </div>
        <Link href="/admin/cooking" className="flex items-center gap-s4 text-label-m text-ember">
          {t('today.open')}
          <CaretLeft size={16} aria-hidden className="ltr:rotate-180" />
        </Link>
      </section>
      {/* KIT-DSH-1: wire to the kitchens contract (DataTable: kitchens.cols, kitchens.dishes, kitchens.statuses) */}
      <StateCard kind="soon" title={ts('title')} body={ts('body')} />
    </>
  );
}
