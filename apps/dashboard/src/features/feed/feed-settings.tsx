'use client';

// No Figma frame (feed.md §6, manager decision): built on the occasions settings tab (occasions/occasion-settings.tsx):
// SettingsTabs, one FormSection of number fields with their ranges, a save bar, a full replace (PUT).
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useState } from 'react';
import { BackButton } from '@/components/shell/back-button';
import { PageHeader } from '@/components/shell/page-header';
import { Button } from '@/components/ui/button';
import { InputField } from '@/components/ui/form-field';
import { FormSection } from '@/components/ui/form-section';
import { Skeleton } from '@/components/ui/skeleton';
import { StateCard } from '@/components/ui/state-card';
import { toast } from '@/components/ui/toast';
import { fieldErrors } from '@/features/catalog/client';
import { readRules } from '@/features/loyalty/types';
import { SettingsTabs } from '@/features/operations/settings-tabs';
import { ApiError, PERMISSION_DENIED, failedState, panelFetch } from '@/lib/panel-fetch';
import { SETTINGS, settingsError, type FeedSettings } from './types';

type Key = keyof FeedSettings;
const KEYS = Object.keys(SETTINGS) as Key[];
const URL_SETTINGS = '/api/admin/settings/feed';
const toDraft = (s: FeedSettings) => Object.fromEntries(KEYS.map((k) => [k, String(s[k])])) as Record<Key, string>;

/** «إعدادات سوق الأعلاف» (GET/PUT /v1/admin/feed/settings, area `settings`). Open whatever the `feed` flag (feed.md §1). */
export function FeedSettingsPage() {
  const t = useTranslations('feed.settings');
  const ts = useTranslations('state');
  const [saved, setSaved] = useState<FeedSettings | 'loading' | 'error' | 'denied' | 'soon'>('loading');
  const [draft, setDraft] = useState<Record<Key, string>>();
  const [errors, setErrors] = useState<Partial<Record<Key, string>>>({});
  const [saving, setSaving] = useState(false);

  const reset = (s: FeedSettings) => {
    setDraft(toDraft(s));
    setErrors({});
  };
  const load = useCallback(async () => {
    setSaved('loading');
    try {
      const s = await panelFetch<FeedSettings>('admin', URL_SETTINGS);
      setSaved(s);
      reset(s);
    } catch (e) {
      setSaved(failedState(e));
    }
  }, []);
  useEffect(() => void load(), [load]);

  const range = (k: Key) => t('errors.range', { min: SETTINGS[k][0], max: SETTINGS[k][1] });
  const cross = (listingDays: number) => t('errors.expiringSoon', { hours: listingDays * 24 });

  async function save() {
    if (!draft || saving) return;
    const r = readRules(draft, SETTINGS);
    if (r.errors) {
      setErrors(Object.fromEntries(Object.entries(r.errors).map(([k, c]) => [k, c === 'required' ? t('errors.required') : range(k as Key)])));
      return toast('error', t('invalid'));
    }
    if (settingsError(r.value)) {
      setErrors({ expiringSoonHours: cross(r.value.listingDays) });
      return toast('error', t('invalid'));
    }
    setSaving(true);
    try {
      const s = await panelFetch<FeedSettings>('admin', URL_SETTINGS, { method: 'PUT', body: JSON.stringify(r.value) });
      setSaved(s);
      reset(s);
      toast('success', t('saved'));
    } catch (e) {
      const f = fieldErrors(e);
      if (f) {
        // The server's rule for each field it names: the cross-check when it holds, else the range.
        setErrors(Object.fromEntries(Object.keys(f).filter((k): k is Key => k in SETTINGS).map((k) => [k, k === 'expiringSoonHours' && settingsError(r.value) ? cross(r.value.listingDays) : range(k)])));
        toast('error', t('invalid'));
      } else if (e instanceof ApiError && e.code === PERMISSION_DENIED) setSaved('denied');
      else toast('error', t('failed'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeader breadcrumb={t('breadcrumb')} title={t('pageTitle')} />
      <SettingsTabs current="feed" />
      {saved === 'denied' && <StateCard kind="denied" title={t('denied.title')} body={t('denied.body')} action={<BackButton label={ts('denied.action')} panel="admin" />} />}
      {saved === 'soon' && <StateCard kind="soon" title={ts('soon.title')} body={ts('soon.body')} />}
      {saved === 'error' && <StateCard kind="error" title={t('error.title')} body={t('error.body')} action={<Button onClick={() => void load()}>{ts('error.action')}</Button>} />}
      {saved === 'loading' && <Skeleton className="h-[320px] w-full" />}
      {typeof saved === 'object' && draft && (
        <form noValidate className="flex w-full flex-col gap-s24" onSubmit={(e) => { e.preventDefault(); void save(); }}>
          <FormSection hug title={t('title')} body={t('body')} invalid={Object.keys(errors).length > 0}>
            <div className="grid grid-cols-[repeat(2,342px)] gap-x-s24 gap-y-s20 max-xl:grid-cols-2 max-md:grid-cols-1">
              {KEYS.map((k) => (
                <InputField key={k} label={t(`fields.${k}`)} hint={t(`hints.${k}`, { min: SETTINGS[k][0], max: SETTINGS[k][1] })} inputMode="numeric" dir="ltr" className="rtl:text-end"
                  value={draft[k]} error={errors[k]}
                  onChange={(e) => { setDraft({ ...draft, [k]: e.target.value }); setErrors(({ [k]: _, ...rest }) => rest); }} />
              ))}
            </div>
            <p className="text-body-m text-ink-2">{t('appliesTo')}</p>
          </FormSection>
          <div className="flex justify-end gap-s12 rounded-md border border-line bg-paper px-s24 py-s16">
            <Button type="submit" loading={saving}>{t('save')}</Button>
            <Button variant="secondary" disabled={saving} onClick={() => reset(saved)}>{t('cancel')}</Button>
          </div>
        </form>
      )}
    </>
  );
}
