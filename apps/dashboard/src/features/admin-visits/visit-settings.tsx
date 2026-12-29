'use client';

import { Trash } from '@phosphor-icons/react';
import { useSearchParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BackButton } from '@/components/shell/back-button';
import { PageHeader } from '@/components/shell/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Chip } from '@/components/ui/chip';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { fieldClass, FormField, InputField } from '@/components/ui/form-field';
import { FormSection } from '@/components/ui/form-section';
import { Skeleton } from '@/components/ui/skeleton';
import { StateCard } from '@/components/ui/state-card';
import { Switch } from '@/components/ui/switch';
import { toast } from '@/components/ui/toast';
import { fieldErrors } from '@/features/catalog/client';
import { readRules } from '@/features/loyalty/types';
import { SettingsTabs } from '@/features/operations/settings-tabs';
import { hm, nameOf } from '@/features/orders/format';
import { halalasOf, sar } from '@/lib/money';
import { ApiError, failedState, panelFetch, PERMISSION_DENIED } from '@/lib/panel-fetch';
import { cn } from '@/lib/utils';
import { fromSlotDrafts, nextSlot, notOfferedReason, readVendorDraft, sheetFieldErrors, type SlotDraft, templateFieldErrors, toSlotDrafts, toVendorDraft, type VendorDraft, type VendorDraftField } from './settings-form';
import { type Day, FARM, SETTINGS, SLOTS, slotsError, STEP, sortSlots, type VendorVisits, type VisitSettings, type VisitVendor, type VisitVendorPage, WEEKDAYS } from './types';

type NumKey = keyof typeof SETTINGS;
const KEYS = Object.keys(SETTINGS) as NumKey[];
const URL = '/api/admin/visits/settings';
type Slots = Record<Day, SlotDraft[]>;
type SlotError = NonNullable<ReturnType<typeof slotsError>>;
const grid = 'grid grid-cols-3 gap-x-s16 gap-y-s12 max-md:grid-cols-1';

/**
 * «زيارات المزارع» settings tab (#168 part B, visits.md §5.4): the default weekly slots and the four numbers (one save,
 * a full replace), then every vendor's visits switch, fee and farm. Open whatever the `visits` flag (§1); area `settings`.
 * `?vendor=<id>` opens that vendor's edit sheet (the link from the vendor's page).
 */
export function VisitSettingsPage() {
  const t = useTranslations('visitSettings');
  const ts = useTranslations('state');
  const [denied, setDenied] = useState(false);
  const onDenied = useCallback(() => setDenied(true), []);
  return (
    <>
      <PageHeader breadcrumb={t('breadcrumb')} title={t('pageTitle')} />
      <SettingsTabs current="visits" />
      {denied ? (
        <StateCard kind="denied" title={ts('denied.title')} body={ts('denied.body')} action={<BackButton label={ts('denied.action')} panel="admin" />} />
      ) : (
        <div className="flex w-full flex-col gap-s24">
          <TemplateForm onDenied={onDenied} />
          <Vendors onDenied={onDenied} />
        </div>
      )}
    </>
  );
}

function TemplateForm({ onDenied }: { onDenied: () => void }) {
  const t = useTranslations('visitSettings');
  const ts = useTranslations('state');
  const locale = useLocale();
  const [saved, setSaved] = useState<VisitSettings | 'loading' | 'error' | 'soon'>('loading');
  const [slots, setSlots] = useState<Slots>();
  const [nums, setNums] = useState<Record<NumKey, string>>();
  const [numErrors, setNumErrors] = useState<Partial<Record<NumKey, string>>>({});
  // A VALIDATION_FAILED the server found that the local rules didn't: the slot's index, or null for the whole day.
  const [serverSlots, setServerSlots] = useState<Partial<Record<Day, number | null>>>({});
  const [saving, setSaving] = useState(false);

  const reset = (s: VisitSettings) => {
    setSlots(Object.fromEntries(WEEKDAYS.map((d) => [d, toSlotDrafts(s.defaultSlots[d])])) as Slots);
    setNums(Object.fromEntries(KEYS.map((k) => [k, String(s[k])])) as Record<NumKey, string>);
    setNumErrors({});
    setServerSlots({});
  };
  const load = useCallback(async () => {
    setSaved('loading');
    try {
      const s = await panelFetch<VisitSettings>('admin', URL);
      setSaved(s);
      reset(s);
    } catch (e) {
      const f = failedState(e);
      if (f === 'denied') onDenied();
      else setSaved(f);
    }
  }, [onDenied]);
  useEffect(() => void load(), [load]);

  const dayErrors = slots ? (Object.fromEntries(WEEKDAYS.map((d) => [d, slotsError(fromSlotDrafts(slots[d]))])) as Record<Day, SlotError | null>) : undefined;
  const numMessage = (k: NumKey, code: string) => (code === 'required' ? t('errors.required') : t('errors.range', { min: SETTINGS[k][0], max: SETTINGS[k][1] }));

  async function save() {
    if (!slots || !nums || !dayErrors || saving) return;
    const r = readRules(nums, SETTINGS);
    setNumErrors(r.errors ? Object.fromEntries(Object.entries(r.errors).map(([k, c]) => [k, numMessage(k as NumKey, c as string)])) : {});
    if (r.errors || WEEKDAYS.some((d) => dayErrors[d])) return toast('error', t('invalid'));
    setSaving(true);
    try {
      const body: VisitSettings = { ...r.value, defaultSlots: Object.fromEntries(WEEKDAYS.map((d) => [d, sortSlots(fromSlotDrafts(slots[d]))])) as VisitSettings['defaultSlots'] };
      const s = await panelFetch<VisitSettings>('admin', URL, { method: 'PUT', body: JSON.stringify(body) });
      setSaved(s);
      reset(s);
      toast('success', t('saved'));
    } catch (e) {
      const fields = fieldErrors(e);
      const bad = fields && templateFieldErrors(fields);
      if (bad && (bad.nums.length || Object.keys(bad.slots).length)) {
        setNumErrors(Object.fromEntries(bad.nums.map((k) => [k, numMessage(k, 'range')])));
        setServerSlots(bad.slots);
        toast('error', t('invalid'));
      } else if (fields) toast('error', t('failed'));
      else if (e instanceof ApiError && e.code === PERMISSION_DENIED) onDenied();
      else toast('error', t('failed'));
    } finally {
      setSaving(false);
    }
  }

  const edit = (d: Day, next: SlotDraft[]) => {
    setSlots({ ...slots!, [d]: next });
    setServerSlots(({ [d]: _, ...rest }) => rest);
  };
  /** The message under one field of slot `i`, from the local rules first, then the server's. */
  function fieldError(d: Day, i: number, field: 'start' | 'end' | 'capacity') {
    const e = dayErrors?.[d];
    const s = slots![d][i]!;
    if (e && e.index === i) {
      const on = e.error === 'capacity' ? 'capacity' : e.error === 'overlap' ? 'start' : e.error === 'order' ? 'end' : STEP.test(s.start) ? 'end' : 'start';
      return on === field ? t(`slots.errors.${e.error}`, { min: SLOTS.capacity[0], max: e.error === 'capacity' ? SLOTS.capacity[1] : SLOTS.max }) : undefined;
    }
    return !e && serverSlots[d] === i && field === 'start' ? t('slots.errors.invalid') : undefined;
  }

  if (saved === 'soon') return <StateCard kind="soon" title={ts('soon.title')} body={ts('soon.body')} />;
  if (saved === 'error') return <StateCard kind="error" title={ts('error.title')} body={ts('error.body')} action={<Button onClick={() => void load()}>{ts('error.action')}</Button>} />;
  if (saved === 'loading' || !slots || !nums || !dayErrors) return <Skeleton className="h-[320px] w-full" />;
  const slotsInvalid = WEEKDAYS.some((d) => dayErrors[d] || d in serverSlots);
  return (
    <form noValidate className="flex w-full flex-col gap-s24" onSubmit={(e) => { e.preventDefault(); void save(); }}>
      <FormSection hug title={t('slots.title')} body={t('slots.body')} invalid={slotsInvalid}>
        {WEEKDAYS.map((d) => {
          const list = slots[d];
          const valid = !dayErrors[d] && list.length > 0 ? sortSlots(fromSlotDrafts(list)) : null;
          const dayLevel = dayErrors[d]?.index === null ? t(`slots.errors.${dayErrors[d]!.error}`, { max: SLOTS.max }) : serverSlots[d] === null ? t('slots.errors.invalid') : undefined;
          return (
            <fieldset key={d} className="flex flex-col gap-s12 border-b border-line pb-s20 last:border-b-0 last:pb-0">
              <legend className="contents">
                <span className="flex flex-wrap items-baseline gap-x-s12 gap-y-s4">
                  <span className="text-label-l text-ink">{t(`days.${d}`)}</span>
                  <span className="text-body-m text-ink-2">
                    {list.length === 0 ? t('slots.closed') : valid ? t('slots.summary', { count: valid.length, from: hm(valid[0]!.start, locale), to: hm(valid[valid.length - 1]!.end, locale) }) : t('slots.count', { count: list.length })}
                  </span>
                </span>
              </legend>
              {list.length > 0 && (
                <ul className="flex flex-col gap-s12">
                  {list.map((s, i) => {
                    const set = (k: keyof SlotDraft, v: string) => edit(d, list.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
                    const n = { day: t(`days.${d}`), n: i + 1 };
                    return (
                      <li key={i} className="flex items-start gap-s12">
                        <div className={`${grid} flex-1`}>
                          <InputField type="time" step={SLOTS.stepMinutes * 60} label={t('slots.start', n)} dir="ltr" className="rtl:text-end" value={s.start} error={fieldError(d, i, 'start')} onChange={(e) => set('start', e.target.value)} />
                          <InputField type="time" step={SLOTS.stepMinutes * 60} label={t('slots.end', n)} dir="ltr" className="rtl:text-end" value={s.end} error={fieldError(d, i, 'end')} onChange={(e) => set('end', e.target.value)} />
                          <InputField label={t('slots.capacity', n)} inputMode="numeric" dir="ltr" className="rtl:text-end" value={s.capacity} error={fieldError(d, i, 'capacity')} onChange={(e) => set('capacity', e.target.value)} />
                        </div>
                        <Button variant="ghost" size="S" className="mt-s32" aria-label={t('slots.remove', n)} onClick={() => edit(d, list.filter((_, j) => j !== i))}>
                          <Trash size={20} aria-hidden />
                        </Button>
                      </li>
                    );
                  })}
                </ul>
              )}
              {dayLevel && <p role="alert" className="text-body-m text-danger">{dayLevel}</p>}
              {list.length < SLOTS.max && (
                <Button variant="secondary" size="S" className="self-start" aria-label={t('slots.addTo', { day: t(`days.${d}`) })} onClick={() => edit(d, [...list, nextSlot(list)])}>{t('slots.add')}</Button>
              )}
            </fieldset>
          );
        })}
      </FormSection>

      <FormSection hug title={t('numbers.title')} body={t('numbers.body')} invalid={Object.keys(numErrors).length > 0}>
        <div className="grid grid-cols-2 gap-x-s24 gap-y-s20 max-md:grid-cols-1">
          {KEYS.map((k) => (
            <InputField key={k} label={t(`numbers.${k}`)} hint={t(`numbers.${k}Hint`, { min: SETTINGS[k][0], max: SETTINGS[k][1] })} inputMode="numeric" dir="ltr" className="rtl:text-end" value={nums[k]} error={numErrors[k]}
              onChange={(e) => { setNums({ ...nums, [k]: e.target.value }); setNumErrors(({ [k]: _, ...rest }) => rest); }} />
          ))}
        </div>
      </FormSection>

      <div className="sticky bottom-0 z-10 flex max-w-[1100px] justify-end gap-s12 border-t border-line bg-paper py-s12">
        <Button type="submit" loading={saving}>{t('save')}</Button>
        <Button variant="secondary" disabled={saving} onClick={() => reset(saved)}>{t('cancel')}</Button>
      </div>
    </form>
  );
}

const FILTERS = { all: undefined, enabled: 'true', disabled: 'false' } as const;
type Filter = keyof typeof FILTERS;
const rowId = (id: string) => `visit-vendor-${id}`;

function Vendors({ onDenied }: { onDenied: () => void }) {
  const t = useTranslations('visitSettings.vendors');
  const ts = useTranslations('state');
  const locale = useLocale();
  const asked = useSearchParams().get('vendor');
  const [filter, setFilter] = useState<Filter>('all');
  const [data, setData] = useState<{ rows: VisitVendor[]; next: string | null } | 'loading' | 'error' | 'soon'>('loading');
  const [more, setMore] = useState(false);
  const [busy, setBusy] = useState<string>();
  const [editing, setEditing] = useState<VisitVendor | null>(null);
  const [draft, setDraft] = useState<VendorDraft>();
  const [errors, setErrors] = useState<Partial<Record<VendorDraftField, true>>>({});
  const [saving, setSaving] = useState(false);
  const latest = useRef(0);
  const handled = useRef(false);

  const fetchPage = useCallback((cursor?: string) => {
    const v = FILTERS[filter];
    return panelFetch<VisitVendorPage>('admin', `/api/admin/visits/vendors?${new URLSearchParams({ ...(v && { visitsEnabled: v }), ...(cursor && { cursor }) })}`);
  }, [filter]);
  const load = useCallback(async () => {
    const req = ++latest.current;
    setData('loading');
    try {
      const p = await fetchPage();
      if (req === latest.current) setData({ rows: p.items, next: p.nextCursor });
    } catch (e) {
      if (req !== latest.current) return;
      const f = failedState(e);
      if (f === 'denied') onDenied();
      else setData(f);
    }
  }, [fetchPage, onDenied]);
  useEffect(() => void load(), [load]);

  const open = (v: VisitVendor) => {
    setEditing(v);
    setDraft(toVendorDraft(v));
    setErrors({});
  };

  /** The next page; `deepLink` lets the `?vendor=` search go on after it (only when it came, for this filter). */
  async function loadMore(deepLink = false): Promise<boolean> {
    if (typeof data !== 'object' || !data.next) return false;
    const req = latest.current;
    setMore(true);
    try {
      const p = await fetchPage(data.next);
      if (req !== latest.current) return false; // the filter changed meanwhile: `load` owns the list now
      if (deepLink) handled.current = false;
      setData({ rows: [...data.rows, ...p.items], next: p.nextCursor });
      return true;
    } catch (e) {
      if (req !== latest.current) return false;
      if (e instanceof ApiError && e.code === PERMISSION_DENIED) onDenied();
      else toast('error', t('failed'));
      return false;
    } finally {
      setMore(false);
    }
  }

  // `?vendor=<id>`: once the list has loaded, page on until the row shows, then scroll to it and open its sheet.
  useEffect(() => {
    if (!asked || handled.current || typeof data !== 'object' || more) return;
    const v = data.rows.find((r) => r.vendorId === asked);
    if (v) {
      handled.current = true;
      document.getElementById(rowId(v.vendorId))?.scrollIntoView({ block: 'center' });
      open(v);
    } else if (data.next) {
      handled.current = true; // until the page lands: a failed page ends the search instead of retrying forever
      void loadMore(true);
    }
    else handled.current = true; // not a vendor of the list: the page as usual
    // eslint-disable-next-line react-hooks/exhaustive-deps -- loadMore reads `data`, which is a dependency
  }, [asked, data, more]);

  /** The row as the answer has it (§3.5): the name, platform and status stay the list's. */
  const merge = (a: VendorVisits) => setData((d) => (typeof d === 'object' ? { ...d, rows: d.rows.map((r) => (r.vendorId === a.vendorId ? { ...r, ...a } : r)) } : d));
  const put = (v: VisitVendor, body: object) => panelFetch<VendorVisits>('admin', `/api/admin/visits/vendors/${v.vendorId}`, { method: 'PUT', body: JSON.stringify(body) });

  async function toggle(v: VisitVendor, on: boolean) {
    setBusy(v.vendorId);
    try {
      merge(await put(v, { visitsEnabled: on }));
      toast('success', t(on ? 'enabled' : 'disabled', { name: nameOf(v.name, locale) }));
    } catch (e) {
      if (e instanceof ApiError && e.code === PERMISSION_DENIED) onDenied();
      else toast('error', t('failed'));
    } finally {
      setBusy(undefined);
    }
  }

  async function saveSheet() {
    if (!editing || !draft || saving) return;
    // The switch may have moved since the sheet opened: the row as the list has it now.
    const row = (typeof data === 'object' && data.rows.find((x) => x.vendorId === editing.vendorId)) || editing;
    const r = readVendorDraft(draft, row.visitsEnabled, halalasOf);
    setErrors(r.errors ?? {});
    if (r.errors) return;
    setSaving(true);
    try {
      merge(await put(editing, r.value));
      toast('success', t('sheet.saved', { name: nameOf(editing.name, locale) }));
      setEditing(null);
    } catch (e) {
      const fields = fieldErrors(e);
      const bad = fields && sheetFieldErrors(fields);
      if (bad && Object.keys(bad).length) setErrors(bad);
      else if (fields) toast('error', t('failed'));
      else if (e instanceof ApiError && e.code === PERMISSION_DENIED) onDenied();
      else toast('error', t('failed'));
    } finally {
      setSaving(false);
    }
  }
  const setField = (k: keyof VendorDraft, v: string | boolean) => {
    setDraft({ ...draft!, [k]: v });
    setErrors(({ [k as VendorDraftField]: _, ...rest }) => rest);
  };

  return (
    <FormSection hug title={t('title')} body={t('body')}>
      <div role="group" aria-label={t('filter.label')} className="flex flex-wrap gap-s8">
        {(Object.keys(FILTERS) as Filter[]).map((f) => (
          <Chip key={f} selected={filter === f} onClick={() => setFilter(f)}>{t(`filter.${f}`)}</Chip>
        ))}
      </div>
      {data === 'loading' && <Skeleton className="h-[200px] w-full" />}
      {data === 'soon' && <StateCard kind="soon" title={ts('soon.title')} body={ts('soon.body')} />}
      {data === 'error' && <StateCard kind="error" title={ts('error.title')} body={ts('error.body')} action={<Button onClick={() => void load()}>{ts('error.action')}</Button>} />}
      {typeof data === 'object' && data.rows.length === 0 && <StateCard kind="search" title={t('empty.title')} body={t('empty.body')} />}
      {typeof data === 'object' && data.rows.length > 0 && (
        <ul aria-label={t('title')} className="flex flex-col divide-y divide-line rounded-sm border border-line">
          {data.rows.map((v) => {
            const name = nameOf(v.name, locale);
            const why = notOfferedReason(v);
            const i = v.farm?.instructions;
            const note = i && (locale === 'en' ? (i.en ?? i.ar) : (i.ar ?? i.en)); // the page's language first
            return (
              <li key={v.vendorId} id={rowId(v.vendorId)} aria-label={name} className="flex flex-wrap items-center justify-between gap-s12 px-s16 py-s12">
                <div className="flex min-w-0 flex-col gap-s4">
                  <span className="flex flex-wrap items-center gap-s8">
                    <span className="text-label-l text-ink">{name}</span>
                    {v.isPlatform && <Badge type="brand">{t('platform')}</Badge>}
                    {v.status === 'suspended' && <Badge type="danger">{t('suspended')}</Badge>}
                    {v.offered ? <Badge type="success">{t('offered')}</Badge> : <Badge type="neutral">{t('notOffered')}</Badge>}
                  </span>
                  <span className="text-body-m text-ink-2">
                    {v.visitFeeHalalas === 0 ? t('free') : t('fee', { fee: sar(v.visitFeeHalalas, locale) })} · {t(v.feeCreditAvailable ? 'credit.yes' : 'credit.no')}
                  </span>
                  <span className="text-body-m text-ink-2">
                    {v.farm ? (v.farm.address ?? <bdi dir="ltr">{`${v.farm.latitude}, ${v.farm.longitude}`}</bdi>) : t('noFarm')}
                  </span>
                  {note && <span title={note} className="line-clamp-1 max-w-[560px] text-body-m text-ink-2">{t('instructionsShown', { text: note })}</span>}
                  {why && <span className="text-caption text-warning">{t(`why.${why}`)}</span>}
                </div>
                <div className="flex items-center gap-s12">
                  <Switch label={t('switch', { name })} hideLabel checked={v.visitsEnabled} disabled={busy === v.vendorId} onChange={(on) => void toggle(v, on)} />
                  <Button variant="secondary" size="S" aria-label={t('editOf', { name })} onClick={() => open(v)}>{t('edit')}</Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {typeof data === 'object' && data.next && (
        <Button variant="secondary" size="S" className="self-start" loading={more} onClick={() => void loadMore()}>{t('more')}</Button>
      )}
      <ConfirmDialog wide open={editing !== null} onOpenChange={(o) => !o && !saving && setEditing(null)} title={editing ? t('sheet.title', { name: nameOf(editing.name, locale) }) : ''}
        body={t('sheet.body')} confirmLabel={t('sheet.save')} loading={saving} onConfirm={() => void saveSheet()}>
        {draft && (
          <div className="flex flex-col gap-s16">
            <InputField label={t('sheet.fee')} hint={t('sheet.feeHint')} inputMode="decimal" dir="ltr" className="rtl:text-end" value={draft.fee} error={errors.fee && t('sheet.errors.fee')} onChange={(e) => setField('fee', e.target.value)} />
            <Checkbox label={t('sheet.feeCredit')} checked={draft.feeCredit} onChange={(c) => setField('feeCredit', c)} />
            <div className="grid grid-cols-2 gap-s16 max-sm:grid-cols-1">
              <InputField label={t('sheet.latitude')} inputMode="decimal" dir="ltr" className="rtl:text-end" value={draft.latitude} error={errors.latitude && t('sheet.errors.latitude', { min: FARM.latitude[0], max: FARM.latitude[1] })} onChange={(e) => setField('latitude', e.target.value)} />
              <InputField label={t('sheet.longitude')} inputMode="decimal" dir="ltr" className="rtl:text-end" value={draft.longitude} error={errors.longitude && t('sheet.errors.longitude', { min: FARM.longitude[0], max: FARM.longitude[1] })} onChange={(e) => setField('longitude', e.target.value)} />
            </div>
            <InputField label={t('sheet.address')} maxLength={FARM.address[1]} value={draft.address} error={errors.address && t('sheet.errors.address', { min: FARM.address[0], max: FARM.address[1] })} onChange={(e) => setField('address', e.target.value)} />
            {(['instructionsAr', 'instructionsEn'] as const).map((k) => (
              <FormField key={k} label={t(`sheet.${k}`)} hint={t('sheet.counter', { count: draft[k].trim().length, max: FARM.instructions })} error={errors[k] && t('sheet.errors.instructions', { max: FARM.instructions })}>
                {({ id, describedBy, invalid }) => (
                  <textarea id={id} dir={k === 'instructionsAr' ? 'rtl' : 'ltr'} rows={3} maxLength={FARM.instructions} aria-describedby={describedBy} aria-invalid={invalid || undefined} value={draft[k]} onChange={(e) => setField(k, e.target.value)} className={cn(fieldClass(invalid), 'h-auto py-s12')} />
                )}
              </FormField>
            ))}
            <p className="text-body-m text-ink-2">{t('sheet.farmHint')}</p>
            <Button variant="ghost" size="S" className="self-start" onClick={() => { setDraft({ ...draft, latitude: '', longitude: '', address: '', instructionsAr: '', instructionsEn: '' }); setErrors(({ fee }) => (fee ? { fee } : {})); }}>
              {t('sheet.clearFarm')}
            </Button>
          </div>
        )}
      </ConfirmDialog>
    </FormSection>
  );
}
