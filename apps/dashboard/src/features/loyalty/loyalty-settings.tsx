'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useState } from 'react';
import { BackButton } from '@/components/shell/back-button';
import { PageHeader } from '@/components/shell/page-header';
import { Button } from '@/components/ui/button';
import { InputField } from '@/components/ui/form-field';
import { Skeleton } from '@/components/ui/skeleton';
import { StateCard } from '@/components/ui/state-card';
import { toast } from '@/components/ui/toast';
import { fieldErrors } from '@/features/catalog/client';
import { useFeatures } from '@/features/flags/context';
import { halalasOf, sar, sarInput } from '@/lib/money';
import { ApiError, failedState, NOT_IMPLEMENTED, panelFetch, PERMISSION_DENIED } from '@/lib/panel-fetch';
import { cn } from '@/lib/utils';
import { type LoyaltySettings, type LoyaltySummary, readRules, type RuleKey, RULES } from './types';
import { TiersCard } from './tiers-card';

type Draft = Record<RuleKey, string>;
const KEYS = Object.keys(RULES) as RuleKey[];
// The point value is typed in riyals as the frame shows it («0.10 ر.س»); every other rule is a whole number.
const toDraft = (s: LoyaltySettings): Draft => Object.fromEntries(KEYS.map((k) => [k, k === 'halalasPerPoint' ? sarInput(s[k]) : String(s[k])])) as Draft;
const fromDraft = (d: Draft): Draft => ({ ...d, halalasPerPoint: d.halalasPerPoint.trim() === '' ? '' : String(halalasOf(d.halalasPerPoint) ?? 'x') });

function Kpi({ label, value, tone }: { label: string; value: string | null; tone?: 'gold' }) {
  return (
    <section aria-label={label} className="flex min-w-0 flex-col gap-s4 tabular-nums">
      <h2 className="text-body-m text-ink-2">{label}</h2>
      {value === null ? <Skeleton className="h-8 w-24" /> : <p className={cn('break-words text-h3 md:text-h2', tone === 'gold' ? 'text-gold-text' : 'text-ink')}>{value}</p>}
    </section>
  );
}

/**
 * «النقاط والمكافآت» (352:34455 and its states 352:40788 loading, 352:41003 empty, 352:41201 error), on LOY-API-1: the
 * summary and the earning rules. Agreed differences (no contract): no rewards table, «إضافة مكافأة» or export;
 * referral points added (in the contract); the minimum redemption is in points, not riyals.
 */
export function LoyaltySettingsPage() {
  const t = useTranslations('loyalty');
  const ts = useTranslations('state');
  const locale = useLocale();
  // The Sahm Al-Khair bonus shows while `charity` is on; hidden, its saved value is sent back unchanged.
  const charity = useFeatures().charity;
  const [saved, setSaved] = useState<LoyaltySettings | 'loading' | 'error' | 'denied' | 'soon'>('loading');
  const [summary, setSummary] = useState<LoyaltySummary | 'loading' | 'failed'>('loading');
  const [draft, setDraft] = useState<Draft>();
  const [errors, setErrors] = useState<Partial<Record<RuleKey, string>>>({});
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setSaved('loading');
    setSummary('loading');
    panelFetch<LoyaltySummary>('admin', '/api/admin/loyalty/summary').then(setSummary, () => setSummary('failed'));
    try {
      const s = await panelFetch<LoyaltySettings>('admin', '/api/admin/loyalty/settings');
      setSaved(s);
      setDraft(toDraft(s));
    } catch (e) {
      setSaved(failedState(e));
    }
  }, []);
  useEffect(() => void load(), [load]);

  const message = (k: RuleKey, code: string) => {
    const [min, max] = RULES[k];
    if (code === 'required') return t('errors.required');
    return k === 'halalasPerPoint' ? t('errors.money', { min: sarInput(min), max: sarInput(max) }) : t('errors.range', { min: min.toLocaleString('en'), max: max.toLocaleString('en') });
  };

  async function save() {
    if (!draft || saving) return;
    const r = readRules(fromDraft(draft), RULES);
    if (r.errors) {
      setErrors(Object.fromEntries(Object.entries(r.errors).map(([k, c]) => [k, message(k as RuleKey, c as string)])));
      return toast('error', t('invalid'));
    }
    setSaving(true);
    try {
      const s = await panelFetch<LoyaltySettings>('admin', '/api/admin/loyalty/settings', { method: 'PUT', body: JSON.stringify(r.value) });
      setSaved(s);
      setDraft(toDraft(s));
      setErrors({});
      toast('success', t('saved'));
      panelFetch<LoyaltySummary>('admin', '/api/admin/loyalty/summary').then(setSummary, () => {}); // the liability follows the point value
    } catch (e) {
      const fields = fieldErrors(e);
      if (fields) {
        setErrors(Object.fromEntries(Object.keys(fields).filter((k) => k in RULES).map((k) => [k, message(k as RuleKey, 'range')])));
        toast('error', t('invalid'));
      } else if (e instanceof ApiError && e.code === PERMISSION_DENIED) setSaved('denied');
      else toast('error', e instanceof ApiError && e.code === NOT_IMPLEMENTED ? ts('soon.toast') : t('failed'));
    } finally {
      setSaving(false);
    }
  }

  const header = <PageHeader breadcrumb={t('breadcrumb')} title={t('title')} />;
  if (saved === 'denied') return <>{header}<StateCard kind="denied" title={ts('denied.title')} body={ts('denied.body')} action={<BackButton label={ts('denied.action')} panel="admin" />} /></>;
  if (saved === 'soon') return <>{header}<StateCard kind="soon" title={ts('soon.title')} body={ts('soon.body')} /></>;
  if (saved === 'error') return <>{header}<StateCard kind="error" title={t('error.title')} body={t('error.body')} action={<Button onClick={() => void load()}>{ts('error.action')}</Button>} /></>;

  const n = (pick: (s: LoyaltySummary) => number, money = false) =>
    typeof summary === 'object' ? (money ? sar(pick(summary), locale) : pick(summary).toLocaleString('en')) : summary === 'failed' ? '—' : null;
  const pointValue = draft ? halalasOf(draft.halalasPerPoint) : null;
  return (
    <>
      {header}
      <div role="group" aria-label={t('kpi.label')} className="grid w-full grid-cols-2 gap-s16 border-b border-line pb-s16 xl:grid-cols-4">
        <Kpi label={t('kpi.outstanding')} value={n((s) => s.outstandingPoints)} />
        <Kpi label={t('kpi.redeemed')} value={n((s) => s.redeemedPoints)} tone="gold" />
        <Kpi label={t('kpi.value')} value={n((s) => s.outstandingValueHalalas, true)} tone="gold" />
        <Kpi label={t('kpi.members')} value={n((s) => s.membersCount)} />
      </div>
      <form noValidate className="flex w-full flex-col gap-s16 rounded-md border border-line bg-paper p-s20" aria-labelledby="rules" onSubmit={(e) => { e.preventDefault(); void save(); }}>
        <div className="flex flex-col gap-s4">
          <h2 id="rules" className="text-h3 text-ink">{t('rules.title')}</h2>
          <p className="text-body-m text-ink-2">{t('rules.body')}</p>
        </div>
        {!draft ? (
          <Skeleton className="h-[220px] w-full" />
        ) : (
          <div className="grid grid-cols-1 gap-x-s16 gap-y-s20 sm:grid-cols-2 xl:grid-cols-4">
            {KEYS.filter((k) => charity || k !== 'charityContributionPoints').map((k) => (
              <InputField
                key={k}
                label={t(`fields.${k}`)}
                hint={k === 'halalasPerPoint' ? t('hints.halalasPerPoint', { value: pointValue ? sar(pointValue * 100, locale) : '—' }) : t(`hints.${k}`)}
                inputMode={k === 'halalasPerPoint' ? 'decimal' : 'numeric'}
                dir="ltr"
                className="rtl:text-end"
                value={draft[k]}
                error={errors[k]}
                onChange={(e) => {
                  setDraft({ ...draft, [k]: e.target.value });
                  setErrors(({ [k]: _, ...rest }) => rest);
                }}
              />
            ))}
          </div>
        )}
        <div className="sticky bottom-0 z-10 flex justify-end gap-s12 border-t border-line bg-paper py-s12">
          <Button type="submit" loading={saving} disabled={!draft}>{t('save')}</Button>
          <Button variant="secondary" disabled={saving || typeof saved !== 'object'} onClick={() => { if (typeof saved === 'object') setDraft(toDraft(saved)); setErrors({}); }}>{t('cancel')}</Button>
        </div>
      </form>
      <TiersCard />
    </>
  );
}
