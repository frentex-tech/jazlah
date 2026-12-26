'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useState } from 'react';
import { BackButton } from '@/components/shell/back-button';
import { PageHeader } from '@/components/shell/page-header';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { StateCard } from '@/components/ui/state-card';
import { Link } from '@/i18n/navigation';
import { dayOf, timeOf } from '@/lib/date';
import { ApiError, failedState, panelFetch } from '@/lib/panel-fetch';
import { cn } from '@/lib/utils';
import { actionLabel, entityLabel } from './audit-labels';
import { auditValueKey, changedKeys, type AuditDetail, type Snapshot } from './types';

type Field = Snapshot[number];

const card = 'flex w-full flex-col gap-s16 rounded-md border border-line bg-paper p-s20';

/**
 * ADM-DSH-1: «مقارنة التغييرات» (135:62363 and its states 135:62472 loading, 135:62585 error): who, when, what and from
 * where, then the values before and after side by side; the changed rows are tinted (before danger-bg, after sand).
 * Old entries have no snapshot: «لا توجد تفاصيل».
 */
export function AuditDiff({ id }: { id: string }) {
  const t = useTranslations('audit');
  const ts = useTranslations('state');
  const tr = useTranslations('roles.areas');
  const tf = useTranslations('features.list');
  const tm = useTranslations();
  const locale = useLocale();
  const [e, setE] = useState<AuditDetail | 'loading' | 'error' | 'denied' | 'soon' | 'missing'>('loading');

  const load = useCallback(async () => {
    setE('loading');
    try {
      setE(await panelFetch<AuditDetail>('admin', `/api/admin/audit-log/${id}`));
    } catch (err) {
      setE(err instanceof ApiError && err.code === 'NOT_FOUND' ? 'missing' : failedState(err));
    }
  }, [id]);
  useEffect(() => void load(), [load]);

  const title = typeof e === 'object' ? `${actionLabel(t, e.action)} #${e.number}` : t('diffTitle');
  const header = <PageHeader breadcrumb={t('diffBreadcrumb', { number: typeof e === 'object' ? `#${e.number}` : '' })} title={title} />;
  if (typeof e !== 'object') {
    return (
      <>
        {header}
        {e === 'loading' && (
          <div role="status" aria-label={t('loading')} className="flex w-full flex-col gap-s24">
            <Skeleton className="h-[188px] w-full" />
            <Skeleton className="h-[220px] w-full" />
          </div>
        )}
        {e === 'missing' && <StateCard kind="search" title={t('missing.title')} body={t('missing.body')} action={<Link href="/admin/audit-log" className="text-label-m text-ember">{t('missing.action')}</Link>} />}
        {e === 'error' && <StateCard kind="error" title={t('error.title')} body={t('error.body')} action={<Button onClick={() => void load()}>{ts('error.action')}</Button>} />}
        {e === 'denied' && <StateCard kind="denied" title={ts('denied.title')} body={ts('denied.body')} action={<BackButton label={ts('denied.action')} panel="admin" />} />}
        {e === 'soon' && <StateCard kind="soon" title={ts('soon.title')} body={ts('soon.body')} />}
      </>
    );
  }

  const changed = changedKeys(e.before, e.after);
  // The API records role areas and feature flags by key (QA A-6): show them by their names on the roles and features
  // screens. An unknown key shows as received.
  const shown = (r: Field): Field => {
    if (r.key === 'permissions' && r.value) {
      return { ...r, value: r.value.split(', ').map((a) => (tr.has(a) ? tr(a) : a)).join(locale === 'ar' ? '، ' : ', ') };
    }
    if (e.action === 'settings.features.updated' && tf.has(`${r.key}.name`)) {
      r = { ...r, label: tf(`${r.key}.name`) };
    }
    const k = auditValueKey(e.entity.type, e.action, r.key, r.value);
    return k ? { ...r, value: tm(k) } : r;
  };
  const none = !e.before && !e.after;
  return (
    <>
      {header}
      <section className={card}>
        <h2 className="text-h3 text-ink">{t('details')}</h2>
        <dl className="grid gap-s12 md:grid-cols-2">
          <Row label={t('cols.actor')} value={e.actor?.name ?? t('system')} />
          <Row label={t('at')} value={`${dayOf(e.at, locale)} · ${timeOf(e.at, locale)}`} />
          <Row label={t('cols.entity')} value={e.entity.label ?? entityLabel(t, e.entity.type)} />
          <Row label={t('cols.ip')} value={<bdi dir="ltr">{e.ip ?? '—'}</bdi>} />
        </dl>
      </section>
      {none ? (
        <StateCard kind="search" className="h-[220px]" title={t('noDetails.title')} body={t('noDetails.body')} />
      ) : (
        <div className="grid w-full grid-cols-2 gap-s24 max-md:grid-cols-1">
          <Side title={t('before')} rows={e.before?.map(shown) ?? null} changed={changed} tint="bg-danger-bg" empty={t('noBefore')} />
          <Side title={t('after')} rows={e.after?.map(shown) ?? null} changed={changed} tint="bg-sand" empty={t('noAfter')} />
        </div>
      )}
    </>
  );
}

function Side({ title, rows, changed, tint, empty }: { title: string; rows: Snapshot | null; changed: Set<string>; tint: string; empty: string }) {
  return (
    <section className={card}>
      <h2 className="text-h3 text-ink">{title}</h2>
      {rows?.length ? (
        <dl className="flex flex-col gap-s8">
          {rows.map((r) => (
            <div key={r.key} className={cn('flex min-h-[38px] items-center justify-between gap-s12 rounded-sm px-s12 text-body-m', changed.has(r.key) && tint)}>
              <dt className="text-ink">{r.label}</dt>
              <dd className="min-w-0 break-words text-end tabular-nums text-ink">{r.value ?? '—'}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="text-body-m text-ink-2">{empty}</p>
      )}
    </section>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-s12 text-body-m">
      <dt className="text-ink-2">{label}</dt>
      <dd className="min-w-0 break-words text-end tabular-nums text-ink">{value}</dd>
    </div>
  );
}
