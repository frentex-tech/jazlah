'use client';

import { Info, Trash } from '@phosphor-icons/react';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useState } from 'react';
import { BackButton } from '@/components/shell/back-button';
import { PageHeader } from '@/components/shell/page-header';
import { Button } from '@/components/ui/button';
import { FormField, InputField } from '@/components/ui/form-field';
import { FormSection } from '@/components/ui/form-section';
import { Skeleton } from '@/components/ui/skeleton';
import { StateCard } from '@/components/ui/state-card';
import { toast } from '@/components/ui/toast';
import { Select } from '@/components/ui/select';
import { fieldErrors, loadAll } from '@/features/catalog/client';
import type { ProductCard } from '@/features/catalog/types';
import { readRules } from '@/features/loyalty/types';
import { SettingsTabs } from '@/features/operations/settings-tabs';
import type { OperationsSettings } from '@/features/operations/types';
import { hm, nameOf } from '@/features/orders/format';
import { usePlatformVendorId } from '@/features/staff/me-context';
import { Link } from '@/i18n/navigation';
import { halalasOf, sarInput } from '@/lib/money';
import { ApiError, failedState, panelFetch, PERMISSION_DENIED } from '@/lib/panel-fetch';
import { type OccasionSettings, PRODUCTS_MAX, SETTINGS, WINDOWS, windowsError } from './types';

type NumKey = keyof typeof SETTINGS;
const KEYS = Object.keys(SETTINGS) as NumKey[];
const URL = '/api/admin/occasions/settings';
const MONEY: NumKey = 'reviewThresholdHalalas';
const toDraft = (s: OccasionSettings) => Object.fromEntries(KEYS.map((k) => [k, k === MONEY ? sarInput(s[k]) : String(s[k])])) as Record<NumKey, string>;
const HINTS: Partial<Record<NumKey, string>> = { depositPct: 'depositHint', reviewThresholdCarcasses: 'reviewHint', reviewThresholdHalalas: 'reviewHint', carcassesPerDay: 'carcassesHint' };

/**
 * The «المناسبات» settings tab (contract §9): a full replace. No frame of its own: the settings pages' FormSection.
 * Open whatever the `occasions` flag (§2). The lead time and cut-off are the operations settings': shown, saved there.
 */
export function OccasionSettingsPage() {
  const t = useTranslations('occasions.settings');
  const ts = useTranslations('state');
  const locale = useLocale();
  const [saved, setSaved] = useState<OccasionSettings | 'loading' | 'error' | 'denied' | 'soon'>('loading');
  const [draft, setDraft] = useState<Record<NumKey, string>>();
  const [windows, setWindows] = useState<{ start: string; end: string }[]>([]);
  const [products, setProducts] = useState<string[]>([]);
  const [errors, setErrors] = useState<Partial<Record<NumKey, string>>>({});
  const [windowError, setWindowError] = useState<{ index: number | null; text: string }>();
  const [saving, setSaving] = useState(false);
  const [lead, setLead] = useState<OperationsSettings['cutoffs']['occasion']>();
  const [productsError, setProductsError] = useState<string>();
  // §9: only the platform vendor's products can be offered, so the picker lists those alone (published).
  const platformVendorId = usePlatformVendorId();
  const [offered, setOffered] = useState<ProductCard[]>([]);
  useEffect(() => {
    if (platformVendorId) loadAll<ProductCard>('admin', `/api/admin/catalog/products?${new URLSearchParams({ status: 'published', vendorId: platformVendorId })}`).then(setOffered, () => {});
  }, [platformVendorId]);
  const names = Object.fromEntries(offered.map((p) => [p.id, nameOf(p.name, locale)]));

  const reset = (s: OccasionSettings) => {
    setDraft(toDraft(s));
    setWindows(s.arrivalWindows.map((w) => ({ ...w })));
    setProducts([...s.productIds]);
    setErrors({});
    setWindowError(undefined);
    setProductsError(undefined);
  };
  const load = useCallback(async () => {
    setSaved('loading');
    try {
      const s = await panelFetch<OccasionSettings>('admin', URL);
      setSaved(s);
      reset(s);
    } catch (e) {
      setSaved(failedState(e));
    }
  }, []);
  useEffect(() => void load(), [load]);
  useEffect(() => {
    panelFetch<OperationsSettings>('admin', '/api/admin/settings/operations').then((s) => setLead(s.cutoffs.occasion), () => {});
  }, []);

  const message = (k: NumKey, code: string) => {
    const [min, max] = SETTINGS[k];
    if (code === 'required') return t('errors.required');
    return k === MONEY ? t('errors.money', { min: sarInput(min), max: (max / 100).toLocaleString('en') }) : t('errors.range', { min, max });
  };
  const windowText = (e: NonNullable<ReturnType<typeof windowsError>>) => ({ index: e.index, text: t(`windows.${e.error}`) });

  async function save() {
    if (!draft || saving) return;
    const r = readRules({ ...draft, [MONEY]: String(halalasOf(draft[MONEY]) ?? 'x') }, SETTINGS);
    const w = windowsError(windows);
    setErrors(r.errors ? Object.fromEntries(Object.entries(r.errors).map(([k, c]) => [k, message(k as NumKey, c as string)])) : {});
    setWindowError(w ? windowText(w) : undefined);
    if (r.errors || w) return toast('error', t('invalid'));
    setSaving(true);
    try {
      const s = await panelFetch<OccasionSettings>('admin', URL, { method: 'PUT', body: JSON.stringify({ ...r.value, arrivalWindows: windows, productIds: products }) });
      setSaved(s);
      reset(s);
      toast('success', t('saved'));
    } catch (e) {
      const fields = fieldErrors(e);
      if (fields) {
        setErrors(Object.fromEntries(Object.keys(fields).filter((k) => k in SETTINGS).map((k) => [k, message(k as NumKey, 'range')])));
        const windowField = Object.keys(fields).find((k) => k.startsWith('arrivalWindows'));
        if (windowField) {
          // The rule the server applied, worked out from what was sent; the field path names the window when it can't be.
          const local = windowsError(windows);
          const index = Number(windowField.split('.')[1]);
          setWindowError(local ? windowText(local) : { index: Number.isInteger(index) ? index : null, text: t('windows.invalid') });
        }
        if (Object.keys(fields).some((k) => k.startsWith('productIds'))) setProductsError(t('products.invalid'));
        toast('error', t('invalid'));
      } else if (e instanceof ApiError && e.code === PERMISSION_DENIED) setSaved('denied');
      else toast('error', t('failed'));
    } finally {
      setSaving(false);
    }
  }

  const setWindow = (i: number, k: 'start' | 'end', v: string) => {
    setWindows(windows.map((w, j) => (j === i ? { ...w, [k]: v } : w)));
    setWindowError(undefined);
  };
  const grid = 'grid grid-cols-[repeat(2,342px)] gap-x-s24 gap-y-s20 max-xl:grid-cols-2 max-md:grid-cols-1';

  return (
    <>
      <PageHeader breadcrumb={t('breadcrumb')} title={t('pageTitle')} />
      <SettingsTabs current="occasions" />
      {saved === 'denied' && <StateCard kind="denied" title={ts('denied.title')} body={ts('denied.body')} action={<BackButton label={ts('denied.action')} panel="admin" />} />}
      {saved === 'soon' && <StateCard kind="soon" title={ts('soon.title')} body={ts('soon.body')} />}
      {saved === 'error' && <StateCard kind="error" title={ts('error.title')} body={ts('error.body')} action={<Button onClick={() => void load()}>{ts('error.action')}</Button>} />}
      {saved === 'loading' && <Skeleton className="h-[320px] w-full" />}
      {typeof saved === 'object' && draft && (
        <form noValidate className="flex w-full flex-col gap-s24" onSubmit={(e) => { e.preventDefault(); void save(); }}>
          <FormSection hug title={t('title')} body={t('body')} invalid={Object.keys(errors).length > 0}>
            <div className={grid}>
              {KEYS.map((k) => (
                <InputField key={k} label={t(k)} hint={HINTS[k] && t(HINTS[k])} inputMode={k === MONEY ? 'decimal' : 'numeric'} dir="ltr" className="rtl:text-end" value={draft[k]} error={errors[k]}
                  onChange={(e) => { setDraft({ ...draft, [k]: e.target.value }); setErrors(({ [k]: _, ...rest }) => rest); }} />
              ))}
            </div>
            <p className="flex items-center gap-s8 text-body-m text-ink-2">
              <Info size={20} aria-hidden className="shrink-0 text-info" />
              <span>
                {lead && <>{t('lead.title')}: {t('lead.value', { days: lead.leadDays, time: lead.time ? hm(lead.time, locale) : 'none' })}. </>}
                {t('lead.body')} <Link href="/admin/settings/operations" className="text-label-m text-ember">{t('lead.link')}</Link>
              </span>
            </p>
          </FormSection>

          <FormSection hug title={t('windows.title')} body={t('windows.body')} invalid={!!windowError}>
            <ul className="flex flex-col gap-s16">
              {windows.map((w, i) => {
                const bad = windowError?.index === i ? windowError.text : undefined;
                return (
                  <li key={i} className="flex items-start gap-s12">
                    <div className={grid}>
                      <InputField label={t('windows.start', { n: i + 1 })} dir="ltr" className="rtl:text-end" placeholder="HH:MM" maxLength={5} value={w.start} error={bad} onChange={(e) => setWindow(i, 'start', e.target.value)} />
                      <InputField label={t('windows.end', { n: i + 1 })} dir="ltr" className="rtl:text-end" placeholder="HH:MM" maxLength={5} value={w.end} error={bad} onChange={(e) => setWindow(i, 'end', e.target.value)} />
                    </div>
                    <Button variant="ghost" size="S" className="mt-s32" aria-label={t('windows.remove', { n: i + 1 })} disabled={windows.length <= WINDOWS.min}
                      onClick={() => { setWindows(windows.filter((_, j) => j !== i)); setWindowError(undefined); }}>
                      <Trash size={20} aria-hidden />
                    </Button>
                  </li>
                );
              })}
            </ul>
            {windowError?.index === null && <p role="alert" className="text-body-m text-danger">{windowError.text}</p>}
            {windows.length < WINDOWS.max && (
              <Button variant="secondary" size="S" className="self-start" onClick={() => setWindows([...windows, { start: '', end: '' }])}>{t('windows.add')}</Button>
            )}
          </FormSection>

          <FormSection hug title={t('products.title')} body={t('products.body')} invalid={!!productsError}>
            {products.length === 0 ? (
              <p className="text-body-m text-ink-2">{t('products.empty')}</p>
            ) : (
              <ul className="flex flex-col gap-s8">
                {products.map((id) => {
                  const name = names[id] ?? t('products.current');
                  return (
                    <li key={id} className="flex items-center justify-between gap-s12 rounded-sm border border-line px-s16 py-s8">
                      <span className="text-body-m text-ink">{name}</span>
                      <Button variant="ghost" size="S" aria-label={t('products.remove', { name })} onClick={() => { setProducts(products.filter((p) => p !== id)); setProductsError(undefined); }}>
                        <Trash size={20} aria-hidden />
                      </Button>
                    </li>
                  );
                })}
              </ul>
            )}
            {productsError && <p role="alert" className="text-body-m text-danger">{productsError}</p>}
            {products.length < PRODUCTS_MAX && (
              <FormField label={t('products.add')}>
                {({ id }) => (
                  <Select id={id} field value="" onChange={(e) => { if (e.target.value) { setProducts([...products, e.target.value]); setProductsError(undefined); } }}>
                    <option value="">{t('products.pick')}</option>
                    {offered.filter((p) => !products.includes(p.id)).map((p) => <option key={p.id} value={p.id}>{nameOf(p.name, locale)}</option>)}
                  </Select>
                )}
              </FormField>
            )}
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
