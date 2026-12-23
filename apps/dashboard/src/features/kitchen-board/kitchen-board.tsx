'use client';

import { Hourglass } from '@phosphor-icons/react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { PageHeader } from '@/components/shell/page-header';
import { Button } from '@/components/ui/button';
import { Notice } from '@/components/ui/notice';
import { Skeleton } from '@/components/ui/skeleton';
import { StateCard } from '@/components/ui/state-card';
import { Tabs } from '@/components/ui/tabs';

const COLUMNS = ['new', 'cooking', 'ready', 'delivered'] as const;
type Tab = 'current' | 'finished';

/**
 * KIT-DSH-1: «لوحة المطبخ» (131:79506; states 131:79598 loading, 131:79653 empty, 131:79720 error; task details sheet
 * 410:39291; finished tab 410:39150). Scaffold: the four columns in the loading look, «قريبًا» until the kitchens
 * contract is locked. The kitchen never sees customer data (kitchen.privacy); the occasion shows only when present.
 */
export function KitchenBoard() {
  const t = useTranslations('kitchen');
  const ts = useTranslations('state.soon');
  const [tab, setTab] = useState<Tab>('current');
  return (
    <>
      <PageHeader
        breadcrumb={t('breadcrumb')}
        title={t('title')}
        actions={
          <>
            <Button disabled>{t('print')}</Button>
            <Button variant="secondary" disabled>{t('export')}</Button>
          </>
        }
      />
      <Tabs label={t('tabsLabel')} value={tab} onChange={setTab} controls="kitchen-panel" idPrefix="kitchen-tab"
        tabs={(['current', 'finished'] as const).map((key) => ({ key, label: t(`tabs.${key}`) }))} />
      <div id="kitchen-panel" role="tabpanel" aria-labelledby={`kitchen-tab-${tab}`} className="flex w-full flex-col gap-s16">
        {tab === 'current' ? (
          <>
            <Notice tone="info" icon={Hourglass} text={ts('body')} />
            {/* KIT-DSH-1: wire to the kitchens contract (cards per column with a count beside each header as in 131:79506: card.*, details sheet: details.*; empty: kitchen.empty) */}
            <div className="grid w-full grid-cols-1 gap-s16 sm:grid-cols-2 xl:grid-cols-4">
              {COLUMNS.map((c) => (
                <section key={c} aria-label={t(`columns.${c}`)} className="flex min-h-[520px] flex-col gap-s12 rounded-md bg-sand p-s12">
                  <h2 className="text-label-m text-ink">{t(`columns.${c}`)}</h2>
                  {[0, 1].map((i) => (
                    <div key={i} aria-hidden className="flex flex-col gap-s8 rounded-md bg-paper p-s12">
                      <Skeleton className="w-3/4" />
                      <Skeleton className="w-1/2" />
                      <Skeleton className="h-6 w-24 rounded-pill" />
                    </div>
                  ))}
                </section>
              ))}
            </div>
          </>
        ) : (
          // KIT-DSH-1: wire to the kitchens contract (DataTable: finished.cols, onTime/late, today/yesterday; finished.note)
          <StateCard kind="soon" title={ts('title')} body={ts('body')} />
        )}
      </div>
    </>
  );
}
