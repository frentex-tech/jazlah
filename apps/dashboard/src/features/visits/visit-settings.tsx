'use client';

import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useState } from 'react';
import { BackButton } from '@/components/shell/back-button';
import { PageHeader } from '@/components/shell/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { fieldClass, FormField, InputField } from '@/components/ui/form-field';
import { FormSection } from '@/components/ui/form-section';
import { Notice } from '@/components/ui/notice';
import { Skeleton } from '@/components/ui/skeleton';
import { StateCard } from '@/components/ui/state-card';
import { Switch } from '@/components/ui/switch';
import { toast } from '@/components/ui/toast';
import { fieldErrors } from '@/features/catalog/client';
import { Kv } from '@/features/feed/kv';
import { ApiError, failedState, NOT_IMPLEMENTED, panelFetch } from '@/lib/panel-fetch';
import { cn } from '@/lib/utils';
import { VISITS_NOT_ENABLED, VisitsTabs } from './parts';
import { settingsBody, settingsForm, type SettingsField, type SettingsForm } from './schema';
import type { VisitSettings } from './types';

const URL = '/api/vendor/visits/settings';
/** The API's fields → the form's (visits.md §5.3). */
const FIELD: Record<string, SettingsField> = { visitFeeHalalas: 'fee', 'farm.latitude': 'latitude', 'farm.longitude': 'longitude', 'farm.address': 'address', 'farm.instructions.ar': 'instructionsAr', 'farm.instructions.en': 'instructionsEn' };

/** «إعدادات الزيارات»: the store's visit fee, fee credit and farm location (visits.md §3.5). No Figma frame. */
export function VisitSettingsForm() {
  const t = useTranslations('visits.settings');
  const tv = useTranslations('visits');
  const ts = useTranslations('state');
  const [data, setData] = useState<VisitSettings | 'loading' | 'error' | 'denied' | 'soon'>('loading');
  const [f, setF] = useState<SettingsForm | null>(null);
  const [errors, setErrors] = useState<SettingsField[]>([]);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setData('loading');
    try {
      const s = await panelFetch<VisitSettings>('vendor', URL);
      setData(s);
      setF(settingsForm(s));
    } catch (e) {
      setData(failedState(e));
    }
  }, []);
  useEffect(() => void load(), [load]);

  const header = (
    <>
      <PageHeader breadcrumb={t('breadcrumb')} title={t('title')} />
      <VisitsTabs current="settings" />
    </>
  );
  if (typeof data !== 'object' || !f) {
    return (
      <>
        {header}
        {data === 'loading' && (
          <div role="status" aria-label={ts('loading')} className="flex w-full max-w-[1100px] flex-col gap-s24">
            <Skeleton className="h-[160px]" />
            <Skeleton className="h-[240px]" />
            <Skeleton className="h-[320px]" />
          </div>
        )}
        {data === 'error' && <StateCard kind="error" title={ts('error.title')} body={ts('error.body')} action={<Button onClick={() => void load()}>{ts('error.action')}</Button>} />}
        {data === 'denied' && <StateCard kind="denied" title={ts('denied.title')} body={ts('denied.body')} action={<BackButton label={ts('denied.action')} panel="vendor" />} />}
        {data === 'soon' && <StateCard kind="soon" title={ts('soon.title')} body={ts('soon.body')} />}
      </>
    );
  }

  const s = data;
  const set = (patch: Partial<SettingsForm>, field?: SettingsField) => {
    setF({ ...f, ...patch });
    if (field) setErrors((was) => was.filter((x) => x !== field));
  };
  const error = (k: SettingsField) => (errors.includes(k) ? t(k === 'fee' ? 'fee.error' : `farm.${k}Error`) : undefined);

  async function save() {
    const out = settingsBody(f!);
    if ('errors' in out) return setErrors(out.errors);
    setBusy(true);
    try {
      const next = await panelFetch<VisitSettings>('vendor', URL, { method: 'PUT', body: JSON.stringify(out.body) });
      setData(next);
      setF(settingsForm(next));
      setErrors([]);
      toast('success', t('saved'));
    } catch (e) {
      const code = e instanceof ApiError ? e.code : '';
      const fields = fieldErrors(e);
      const mapped = fields ? Object.keys(fields).flatMap((k) => (FIELD[k] ? [FIELD[k]] : [])) : [];
      if (mapped.length) setErrors(mapped);
      else if (code === VISITS_NOT_ENABLED) {
        toast('error', t('state.adminNotice'));
        void load();
      } else toast('error', code === NOT_IMPLEMENTED ? ts('soon.toast') : (e instanceof ApiError && e.serverMessage) || tv('failed'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {header}
      <FormSection title={t('state.title')} body={t('state.body')}>
        {!s.visitsEnabled && <Notice text={t('state.adminNotice')} role="status" />}
        <dl className="flex max-w-[460px] flex-col gap-s12">
          <Kv k={t('state.enabled')} v={<Badge type={s.visitsEnabled ? 'success' : 'neutral'}>{t(s.visitsEnabled ? 'state.on' : 'state.off')}</Badge>} />
          <Kv k={t('state.offered')} v={<Badge type={s.offered ? 'success' : 'neutral'}>{t(s.offered ? 'state.yes' : 'state.no')}</Badge>} />
        </dl>
      </FormSection>

      <FormSection title={t('fee.title')} body={t('fee.body')} invalid={errors.includes('fee')}>
        <div className="max-w-[342px] max-md:max-w-none">
          <InputField label={t('fee.label')} hint={t('fee.hint')} error={error('fee')} inputMode="decimal" maxLength={12} value={f.fee} onChange={(e) => set({ fee: e.target.value }, 'fee')} />
        </div>
        <div className="flex flex-col gap-s4">
          <Switch label={t('fee.credit')} checked={f.credit} describedBy="visits-credit-hint" onChange={(credit) => set({ credit })} />
          <p id="visits-credit-hint" className="text-body-m text-muted">{t('fee.creditHint')}</p>
        </div>
      </FormSection>

      <FormSection title={t('farm.title')} body={t('farm.body')} invalid={errors.some((k) => k !== 'fee')}>
        <div className="flex flex-col gap-s4">
          <Switch label={t('farm.none')} checked={f.noFarm} describedBy="visits-farm-hint" onChange={(noFarm) => (set({ noFarm }), setErrors((was) => was.filter((x) => x === 'fee')))} />
          <p id="visits-farm-hint" className="text-body-m text-muted">{t('farm.noneHint')}</p>
        </div>
        {!f.noFarm && (
          <div className="grid grid-cols-2 gap-s16 max-md:grid-cols-1">
            <InputField label={t('farm.latitude')} error={error('latitude')} inputMode="decimal" dir="ltr" maxLength={20} placeholder="24.7136" value={f.latitude} onChange={(e) => set({ latitude: e.target.value }, 'latitude')} />
            <InputField label={t('farm.longitude')} error={error('longitude')} inputMode="decimal" dir="ltr" maxLength={20} placeholder="46.6753" value={f.longitude} onChange={(e) => set({ longitude: e.target.value }, 'longitude')} />
            <div className="col-span-2 max-md:col-span-1">
              <InputField label={t('farm.address')} error={error('address')} dir="auto" maxLength={200} value={f.address} onChange={(e) => set({ address: e.target.value }, 'address')} />
            </div>
            {(['instructionsAr', 'instructionsEn'] as const).map((k) => (
              <FormField key={k} label={t(`farm.${k}`)} hint={t('farm.instructionsHint')} error={error(k)}>
                {({ id, describedBy, invalid }) => (
                  <textarea id={id} rows={3} maxLength={500} dir={k === 'instructionsAr' ? 'rtl' : 'ltr'} aria-describedby={describedBy} aria-invalid={invalid || undefined} value={f[k]} onChange={(e) => set({ [k]: e.target.value }, k)} className={cn(fieldClass(invalid), 'h-auto py-s12')} />
                )}
              </FormField>
            ))}
          </div>
        )}
        <Button className="self-start max-sm:w-full" loading={busy} disabled={!s.visitsEnabled} onClick={() => void save()}>{t('save')}</Button>
      </FormSection>
    </>
  );
}
