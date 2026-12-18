'use client';

import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useState } from 'react';
import { BackButton } from '@/components/shell/back-button';
import { PageHeader } from '@/components/shell/page-header';
import { Button } from '@/components/ui/button';
import { FormSection } from '@/components/ui/form-section';
import { InputField } from '@/components/ui/form-field';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { StateCard } from '@/components/ui/state-card';
import { Switch } from '@/components/ui/switch';
import { toast } from '@/components/ui/toast';
import { fieldErrors } from '@/features/catalog/client';
import { readRules } from '@/features/loyalty/types';
import { SettingsTabs } from '@/features/operations/settings-tabs';
import { halalasOf, sarInput } from '@/lib/money';
import { ApiError, failedState, NOT_IMPLEMENTED, panelFetch, PERMISSION_DENIED } from '@/lib/panel-fetch';
import { ANIMALS, type Animal, type CharitySettings, SETTINGS } from './types';

type NumKey = keyof typeof SETTINGS;
const URL = '/api/admin/charity/settings';
const toDraft = (s: CharitySettings) => ({ nextTotalShares: String(s.nextTotalShares), nextPriceHalalasPerShare: sarInput(s.nextPriceHalalasPerShare), maxSharesPerContribution: String(s.maxSharesPerContribution) });

/**
 * The «سهم الخير» settings tab (FR-ADM-13): the next batch's rules. No frame of its own: the settings pages' FormSection
 * (131:24074). Shown only while the `charity` flag is on.
 */
export function CharitySettingsPage() {
  const t = useTranslations('charity.settings');
  const tf = useTranslations('charity.form');
  const ta = useTranslations('charity.animals');
  const tl = useTranslations('loyalty');
  const ts = useTranslations('state');
  const [saved, setSaved] = useState<CharitySettings | 'loading' | 'error' | 'denied' | 'soon'>('loading');
  const [auto, setAuto] = useState(false);
  const [animal, setAnimal] = useState<Animal>('camel');
  const [draft, setDraft] = useState<Record<NumKey, string>>();
  const [errors, setErrors] = useState<Partial<Record<NumKey, string>>>({});
  const [saving, setSaving] = useState(false);

  const reset = (s: CharitySettings) => {
    setAuto(s.autoOpenNext);
    setAnimal(s.nextAnimal);
    setDraft(toDraft(s));
    setErrors({});
  };
  const load = useCallback(async () => {
    setSaved('loading');
    try {
      const s = await panelFetch<CharitySettings>('admin', URL);
      setSaved(s);
      reset(s);
    } catch (e) {
      setSaved(failedState(e));
    }
  }, []);
  useEffect(() => void load(), [load]);

  const message = (k: NumKey, code: string) => {
    const [min, max] = SETTINGS[k];
    if (code === 'required') return tl('errors.required');
    return k === 'nextPriceHalalasPerShare' ? tl('errors.money', { min: sarInput(min), max: (max / 100).toLocaleString('en') }) : tl('errors.range', { min, max });
  };
  async function save() {
    if (!draft || saving) return;
    const r = readRules({ ...draft, nextPriceHalalasPerShare: String(halalasOf(draft.nextPriceHalalasPerShare) ?? 'x') }, SETTINGS);
    if (r.errors) {
      setErrors(Object.fromEntries(Object.entries(r.errors).map(([k, c]) => [k, message(k as NumKey, c as string)])));
      return toast('error', tl('invalid'));
    }
    setSaving(true);
    try {
      const s = await panelFetch<CharitySettings>('admin', URL, { method: 'PUT', body: JSON.stringify({ autoOpenNext: auto, nextAnimal: animal, ...r.value }) });
      setSaved(s);
      reset(s);
      toast('success', t('saved'));
    } catch (e) {
      const fields = fieldErrors(e);
      if (fields) {
        setErrors(Object.fromEntries(Object.keys(fields).filter((k) => k in SETTINGS).map((k) => [k, message(k as NumKey, 'range')])));
        toast('error', tl('invalid'));
      } else if (e instanceof ApiError && e.code === PERMISSION_DENIED) setSaved('denied');
      else toast('error', e instanceof ApiError && e.code === NOT_IMPLEMENTED ? ts('soon.toast') : tl('failed'));
    } finally {
      setSaving(false);
    }
  }

  const num = (k: NumKey, label: string, hint?: string) =>
    draft && (
      <InputField label={label} hint={hint} inputMode={k === 'nextPriceHalalasPerShare' ? 'decimal' : 'numeric'} dir="ltr" className="rtl:text-end" value={draft[k]} error={errors[k]}
        onChange={(e) => { setDraft({ ...draft, [k]: e.target.value }); setErrors(({ [k]: _, ...rest }) => rest); }} />
    );
  return (
    <>
      <PageHeader breadcrumb={t('breadcrumb')} title={t('title')} />
      <SettingsTabs current="charity" />
      {saved === 'denied' && <StateCard kind="denied" title={ts('denied.title')} body={ts('denied.body')} action={<BackButton label={ts('denied.action')} panel="admin" />} />}
      {saved === 'soon' && <StateCard kind="soon" title={ts('soon.title')} body={ts('soon.body')} />}
      {saved === 'error' && <StateCard kind="error" title={ts('error.title')} body={ts('error.body')} action={<Button onClick={() => void load()}>{ts('error.action')}</Button>} />}
      {saved === 'loading' && <Skeleton className="h-[320px] w-full" />}
      {typeof saved === 'object' && (
        <form noValidate className="flex w-full flex-col gap-s24" onSubmit={(e) => { e.preventDefault(); void save(); }}>
          <FormSection hug title={t('title')} body={t('body')} invalid={Object.keys(errors).length > 0}>
            <Switch label={t('autoOpenNext')} checked={auto} onChange={setAuto} />
            <div className="grid grid-cols-[repeat(2,342px)] gap-x-s24 gap-y-s20 max-xl:grid-cols-2 max-md:grid-cols-1">
              <div className="flex flex-col gap-s8">
                <span className="text-label-m text-ink-2">{t('nextAnimal')}</span>
                <Select aria-label={t('nextAnimal')} className="w-full" value={animal} onChange={(e) => setAnimal(e.target.value as Animal)}>
                  {ANIMALS.map((a) => <option key={a} value={a}>{ta(a)}</option>)}
                </Select>
              </div>
              {num('nextTotalShares', t('nextTotalShares'), tf('sharesHint', { min: SETTINGS.nextTotalShares[0], max: SETTINGS.nextTotalShares[1] }))}
              {num('nextPriceHalalasPerShare', t('nextPrice'), tf('priceHint'))}
              {num('maxSharesPerContribution', t('maxShares'), tf('sharesHint', { min: SETTINGS.maxSharesPerContribution[0], max: SETTINGS.maxSharesPerContribution[1] }))}
            </div>
          </FormSection>
          <div className="flex justify-end gap-s12 rounded-md border border-line bg-paper px-s24 py-s16">
            <Button type="submit" loading={saving}>{tl('save')}</Button>
            <Button variant="secondary" disabled={saving} onClick={() => reset(saved)}>{tl('cancel')}</Button>
          </div>
        </form>
      )}
    </>
  );
}
