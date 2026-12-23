'use client';

import { Plus, Trash } from '@phosphor-icons/react';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useState } from 'react';
import { BackButton } from '@/components/shell/back-button';
import { PageHeader } from '@/components/shell/page-header';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { DatePicker } from '@/components/ui/date-picker';
import { FormField, InputField, TextInput } from '@/components/ui/form-field';
import { FormSection } from '@/components/ui/form-section';
import { Notice } from '@/components/ui/notice';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { StateCard } from '@/components/ui/state-card';
import { Switch } from '@/components/ui/switch';
import { toast } from '@/components/ui/toast';
import { fieldErrors } from '@/features/catalog/client';
import { hm, nameOf } from '@/features/orders/format';
import { longDay } from '@/lib/calendar';
import { addDays, dayOf } from '@/lib/date';
import { ApiError, failedState, panelFetch, PERMISSION_DENIED, TRANSACTION_CONFLICT } from '@/lib/panel-fetch';
import { AdhaTabs } from './adha-tabs';
import { bodyOf, type CuttingStyles, type Draft, type DraftDay, type DraftSlot, draftOf, EMPTY, errorKey, FEATURE_DISABLED, LIMITS, METHODS, phaseKey, type Season } from './types';

const BASE = '/api/admin/adha-season';
type View = 'loading' | 'error' | 'denied' | 'soon' | 'disabled' | 'ready';
const REFUSED = ['NOT_FOUND', 'ADHA_SEASON_NO_DAYS', 'ADHA_SEASON_ENDED'];
const detailsOf = (e: unknown) => (e instanceof ApiError ? (e.details ?? {}) : {}) as { date?: string; start?: string; booked?: number; maxVendorBooked?: number };

/** «إعدادات الأضحى» (ADH-DSH-1, Figma d4 «Adha/Settings»): the season switch, its dates, and each day's slots, cuts and method (§2). */
export function AdhaSeason() {
  const t = useTranslations('adha');
  const ts = useTranslations('state');
  const locale = useLocale();
  const [view, setView] = useState<View>('loading');
  const [season, setSeason] = useState<Season | null>(null);
  const [cuts, setCuts] = useState<CuttingStyles['items']>([]);
  const [draft, setDraft] = useState<Draft>(EMPTY);
  // API field path → message: the form's own checks and the API's VALIDATION_FAILED land on the same fields.
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [refusal, setRefusal] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<boolean | null>(null);
  const [busy, setBusy] = useState<'save' | 'switch' | null>(null);

  const show = (s: Season | null) => {
    setSeason(s);
    setDraft(s ? draftOf(s) : EMPTY);
    setErrors({});
    setNotice(null);
    setRefusal(null);
  };
  const load = useCallback(async () => {
    setView('loading');
    try {
      const [s, c] = await Promise.all([
        // §2.1: NOT_FOUND before the first save is the empty form, not an error.
        panelFetch<Season>('admin', BASE).catch((e: unknown) => {
          if (e instanceof ApiError && e.code === 'NOT_FOUND') return null;
          throw e;
        }),
        panelFetch<CuttingStyles>('admin', `${BASE}/cutting-styles`),
      ]);
      setCuts(c.items);
      show(s);
      setView('ready');
    } catch (e) {
      setView(e instanceof ApiError && e.code === FEATURE_DISABLED ? 'disabled' : failedState(e));
    }
  }, []);
  useEffect(() => void load(), [load]);

  const name = (n: { ar: string; en: string }) => nameOf(n, locale);
  const texts = (fields: Record<string, string>) => Object.fromEntries(Object.entries(fields).map(([f, c]) => [f, t(`season.errors.${errorKey(f, c)}`)]));
  const clear = (...paths: string[]) => setErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => !paths.includes(k))));
  const set = (patch: Partial<Draft>, ...paths: string[]) => {
    setDraft((d) => ({ ...d, ...patch }));
    clear(...paths);
  };
  const setDay = (i: number, patch: Partial<DraftDay>, ...paths: string[]) => {
    setDraft((d) => ({ ...d, days: d.days.map((x, k) => (k === i ? { ...x, ...patch } : x)) }));
    clear(...paths);
  };
  const setSlot = (i: number, j: number, patch: Partial<DraftSlot>, path: string) =>
    setDay(i, { slots: draft.days[i]!.slots.map((x, k) => (k === j ? { ...x, ...patch } : x)) }, path, `days.${i}.slots.${j}`);

  /** The area or the flag was taken away mid-session: the page shows why, with nothing left open over it. */
  function gone(e: unknown) {
    if (!(e instanceof ApiError) || (e.code !== PERMISSION_DENIED && e.code !== FEATURE_DISABLED)) return false;
    setConfirm(null);
    if (e.code === FEATURE_DISABLED) toast('error', t('disabled.title'));
    setView(e.code === PERMISSION_DENIED ? 'denied' : 'disabled');
    return true;
  }

  async function save() {
    if (busy) return;
    const built = bodyOf(draft, season);
    setNotice(null);
    if ('errors' in built) {
      setErrors(texts(built.errors));
      return toast('error', t('season.invalid'));
    }
    setBusy('save');
    try {
      // The answer is the next GET's body (§2.2): shown as it comes, no re-read.
      show(await panelFetch<Season>('admin', BASE, { method: 'PUT', body: JSON.stringify(built.body) }));
      toast('success', t('season.saved'));
    } catch (e) {
      if (gone(e)) return;
      const fields = fieldErrors(e);
      const code = e instanceof ApiError ? e.code : '';
      const d = detailsOf(e);
      if (fields) {
        setErrors(texts(fields));
        toast('error', t('season.invalid'));
      } else if (code === 'ADHA_CAPACITY_BELOW_BOOKED') {
        const i = draft.days.findIndex((x) => x.date === d.date);
        const j = draft.days[i]?.slots.findIndex((x) => x.start === d.start) ?? -1;
        setErrors({ [`days.${i}.slots.${j}.capacity`]: t('season.errors.belowBooked', { booked: d.maxVendorBooked ?? 0 }) });
        toast('error', t('season.invalid'));
      } else if (code === 'ADHA_SLOT_HAS_BOOKINGS') {
        setNotice(t('season.conflicts.ADHA_SLOT_HAS_BOOKINGS', { start: hm(d.start ?? '', locale), day: d.date ? longDay(d.date, locale) : '', booked: d.booked ?? 0 }));
      } else if (code === 'ADHA_SEASON_EMPTIED') {
        setNotice(t('season.conflicts.ADHA_SEASON_EMPTIED'));
      } else if (code === TRANSACTION_CONFLICT) {
        toast('error', t('season.conflicts.TRANSACTION_CONFLICT'));
        void load();
      } else toast('error', t('season.failed'));
    } finally {
      setBusy(null);
    }
  }

  async function toggle(on: boolean) {
    setBusy('switch');
    setRefusal(null);
    try {
      // Answers the season (the GET shape); the unsaved edits in the form stay.
      setSeason(await panelFetch<Season>('admin', `${BASE}/${on ? 'activate' : 'deactivate'}`, { method: 'POST' }));
      setConfirm(null);
      toast('success', t(on ? 'season.active.on' : 'season.active.off'));
    } catch (e) {
      if (gone(e)) return;
      setConfirm(null);
      const code = e instanceof ApiError ? e.code : '';
      if (REFUSED.includes(code)) setRefusal(t(`season.active.refused.${code}`));
      else toast('error', t('season.active.failed'));
    } finally {
      setBusy(null);
    }
  }

  const options = draft.eidDate ? [0, 1, 2, 3].map((n) => addDays(draft.eidDate, n)) : [];
  const free = options.find((o) => !draft.days.some((d) => d.date === o));
  const addDay = () => free && set({ days: [...draft.days, { date: free, methods: 'both', cookingAllowed: false, allowedCutIds: [], slots: [] } satisfies DraftDay].sort((a, b) => a.date.localeCompare(b.date)) }, 'days');
  const removeDay = (i: number) => {
    setDraft((d) => ({ ...d, days: d.days.filter((_, k) => k !== i) }));
    setErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => !k.startsWith('days.'))));
  };
  const removeSlot = (i: number, j: number) => {
    setDraft((d) => ({ ...d, days: d.days.map((x, k) => (k === i ? { ...x, slots: x.slots.filter((_, m) => m !== j) } : x)) }));
    setErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => !k.startsWith(`days.${i}.slots`))));
  };
  const err = (path: string) => errors[path];
  const phase = season && phaseKey(season);
  const title = season ? t('season.title', { year: season.hijriYear }) : t('season.titleNew');

  return (
    <>
      <PageHeader breadcrumb={t('season.breadcrumb')} title={title} />
      <AdhaTabs current="season" />
      {view === 'denied' && <StateCard kind="denied" title={ts('denied.title')} body={ts('denied.body')} action={<BackButton label={ts('denied.action')} panel="admin" />} />}
      {view === 'soon' && <StateCard kind="soon" title={ts('soon.title')} body={ts('soon.body')} />}
      {view === 'disabled' && <StateCard kind="soon" title={t('disabled.title')} body={t('disabled.body')} />}
      {view === 'error' && <StateCard kind="error" title={ts('error.title')} body={ts('error.body')} action={<Button onClick={() => void load()}>{ts('error.action')}</Button>} />}
      {view === 'loading' && <Skeleton className="h-[320px] w-full" />}
      {view === 'ready' && (
        <form noValidate className="flex w-full flex-col gap-s24" onSubmit={(e) => { e.preventDefault(); void save(); }}>
          <section className="flex w-full flex-col gap-s12 rounded-md border border-line bg-paper p-s24 max-md:p-s16">
            <div className="flex items-center justify-between gap-s16">
              <div className="flex min-w-0 flex-col gap-s4">
                <h2 className="text-h2 text-ink">{t('season.active.title')}</h2>
                <p className="text-body-m text-ink-2">
                  {phase ? t(`season.phase.${phase}`, { date: season ? dayOf(season.bookingOpensAt, locale) : '' }) : t('season.active.unsaved')}
                </p>
              </div>
              <Switch label={t('season.active.label')} hideLabel checked={!!season?.isActive} disabled={!season || busy !== null} onChange={setConfirm} />
            </div>
            {refusal && <Notice text={refusal} />}
          </section>

          <FormSection hug title={t('season.dates.title')} body={t('season.dates.body')} invalid={['hijriYear', 'bookingOpensAt', 'earlyBookingEndsAt', 'lastBookingDate', 'eidDate', 'cancelUntilHoursBefore'].some(err)}>
            <div className="grid grid-cols-[repeat(2,342px)] gap-x-s24 gap-y-s20 max-xl:grid-cols-2 max-md:grid-cols-1">
              <InputField label={t('season.dates.hijriYear')} inputMode="numeric" dir="ltr" className="rtl:text-end" value={draft.hijriYear} error={err('hijriYear')} onChange={(e) => set({ hijriYear: e.target.value }, 'hijriYear')} />
              <InputField label={t('season.dates.cancelUntilHoursBefore')} hint={t('season.dates.cancelHint')} inputMode="numeric" dir="ltr" className="rtl:text-end" value={draft.cancelUntilHoursBefore} error={err('cancelUntilHoursBefore')} onChange={(e) => set({ cancelUntilHoursBefore: e.target.value }, 'cancelUntilHoursBefore')} />
              {([
                ['bookingOpensOn', 'bookingOpensAt', undefined],
                ['earlyEndsOn', 'earlyBookingEndsAt', t('season.dates.earlyHint')],
                ['lastBookingDate', 'lastBookingDate', undefined],
                ['eidDate', 'eidDate', t('season.dates.eidHint')],
              ] as const).map(([k, path, hint]) => (
                <FormField key={k} label={t(`season.dates.${path}`)} hint={hint} error={err(path)}>
                  {({ id, describedBy, invalid }) => <DatePicker id={id} field invalid={invalid} aria-describedby={describedBy} value={draft[k]} onChange={(v) => set({ [k]: v }, path)} />}
                </FormField>
              ))}
            </div>
          </FormSection>

          <FormSection hug title={t('season.days.title')} body={t('season.days.body')} invalid={Object.keys(errors).some((k) => k.startsWith('days'))}>
            {draft.days.length === 0 && <p className="text-body-m text-ink-2">{t('season.days.empty')}</p>}
            {draft.days.map((d, i) => {
              const saved = season?.days.find((x) => x.date === d.date);
              const picks = [...cuts, ...(saved?.allowedCuts.filter((c) => !cuts.some((x) => x.id === c.id)) ?? [])];
              const p = `days.${i}`;
              return (
                <fieldset key={i} className="flex min-w-0 flex-col gap-s16 border-b border-line pb-s20 last:border-0 last:pb-0">
                  <legend className="mb-s12 flex w-full items-center justify-between gap-s12">
                    <span className="min-w-0 text-h3 text-ink">{saved ? `${name(saved.label)} · ${longDay(d.date, locale)}` : longDay(d.date, locale)}</span>
                    <Button variant="ghost" size="S" onClick={() => removeDay(i)}><Trash size={18} aria-hidden />{t('season.days.remove')}</Button>
                  </legend>
                  <FormField label={t('season.days.date')} error={err(`${p}.date`)} className="w-[342px] max-md:w-full">
                    {({ id, describedBy, invalid }) => (
                      <Select id={id} field aria-describedby={describedBy} invalid={invalid} value={d.date} onChange={(e) => setDay(i, { date: e.target.value }, `${p}.date`)}>
                        {[...new Set([...options, d.date])].sort().map((o) => (
                          <option key={o} value={o} disabled={o !== d.date && draft.days.some((x) => x.date === o)}>{longDay(o, locale)}</option>
                        ))}
                      </Select>
                    )}
                  </FormField>

                  {d.slots.map((s, j) => (
                    <div key={j} className="flex flex-col gap-s8">
                      <div className="grid grid-cols-[1fr_1fr_1fr_auto] items-start gap-s16 max-md:grid-cols-2">
                        {(['start', 'end'] as const).map((k) => (
                          <FormField key={k} label={t(`season.days.${k}`)} error={err(`${p}.slots.${j}.${k}`)}>
                            {({ id, describedBy, invalid }) => <TextInput id={id} type="time" dir="ltr" className="rtl:text-end" aria-describedby={describedBy} invalid={invalid} value={s[k]} onChange={(e) => setSlot(i, j, { [k]: e.target.value }, `${p}.slots.${j}.${k}`)} />}
                          </FormField>
                        ))}
                        <InputField label={t('season.days.capacity')} inputMode="numeric" dir="ltr" className="rtl:text-end" value={s.capacity} error={err(`${p}.slots.${j}.capacity`)} onChange={(e) => setSlot(i, j, { capacity: e.target.value }, `${p}.slots.${j}.capacity`)} />
                        <Button variant="ghost" size="S" aria-label={t('season.days.removeSlot')} className="mt-[30px] h-[52px] px-s12" onClick={() => removeSlot(i, j)}>
                          <Trash size={20} aria-hidden />
                        </Button>
                      </div>
                      {err(`${p}.slots.${j}`) && <p role="alert" className="text-body-m text-danger">{err(`${p}.slots.${j}`)}</p>}
                    </div>
                  ))}
                  {(err(`${p}.slots`) || d.slots.length === 0) && <p role={err(`${p}.slots`) ? 'alert' : undefined} className={err(`${p}.slots`) ? 'text-body-m text-danger' : 'text-body-m text-ink-2'}>{err(`${p}.slots`) ?? t('season.days.noSlots')}</p>}
                  <Button variant="secondary" size="S" className="self-start" disabled={d.slots.length >= LIMITS.slots} onClick={() => setDay(i, { slots: [...d.slots, { start: '', end: '', capacity: '' }] }, `${p}.slots`)}>
                    <Plus size={18} aria-hidden />{t('season.days.addSlot')}
                  </Button>

                  <fieldset className="flex flex-col gap-s8">
                    <legend className="mb-s8 text-label-m text-ink-2">{t('season.days.cuts')}</legend>
                    <div className="flex flex-wrap gap-x-s24">
                      {picks.map((c) => (
                        <Checkbox key={c.id} label={name(c.name)} invalid={!!err(`${p}.allowedCutIds`)} checked={d.allowedCutIds.includes(c.id)}
                          onChange={(v) => setDay(i, { allowedCutIds: v ? [...d.allowedCutIds, c.id] : d.allowedCutIds.filter((x) => x !== c.id) }, `${p}.allowedCutIds`)} />
                      ))}
                    </div>
                    {err(`${p}.allowedCutIds`) && <p role="alert" className="text-body-m text-danger">{err(`${p}.allowedCutIds`)}</p>}
                  </fieldset>

                  <div className="flex flex-wrap items-end justify-between gap-s16">
                    <fieldset className="flex flex-col gap-s8">
                      <legend className="mb-s8 text-label-m text-ink-2">{t('season.days.method')}</legend>
                      <div className="flex flex-wrap gap-x-s24">
                        {METHODS.map((m) => (
                          <label key={m} className="flex min-h-11 items-center gap-s8 text-body-l text-ink">
                            <input type="radio" name={`methods-${i}`} className="size-5 accent-ember" checked={d.methods === m} onChange={() => setDay(i, { methods: m }, `${p}.methods`)} />
                            {t(`season.methods.${m}`)}
                          </label>
                        ))}
                      </div>
                      {err(`${p}.methods`) && <p role="alert" className="text-body-m text-danger">{err(`${p}.methods`)}</p>}
                    </fieldset>
                    <Switch label={t('season.days.cookingAllowed')} checked={d.cookingAllowed} onChange={(v) => setDay(i, { cookingAllowed: v })} />
                  </div>
                </fieldset>
              );
            })}
            {err('days') && <p role="alert" className="text-body-m text-danger">{err('days')}</p>}
            <div className="flex flex-col gap-s8">
              <Button variant="secondary" size="S" className="self-start" disabled={!free || draft.days.length >= LIMITS.days} onClick={addDay}>
                <Plus size={18} aria-hidden />{t('season.days.add')}
              </Button>
              {!draft.eidDate && <p className="text-body-m text-ink-2">{t('season.days.addHint')}</p>}
            </div>
          </FormSection>

          {notice && <Notice text={notice} />}
          <div className="flex justify-end gap-s12 rounded-md border border-line bg-paper px-s24 py-s16 max-md:px-s16">
            <Button type="submit" loading={busy === 'save'}>{t('season.save')}</Button>
            <Button variant="secondary" disabled={busy === 'save'} onClick={() => show(season)}>{t('season.cancel')}</Button>
          </div>
        </form>
      )}
      <ConfirmDialog
        open={confirm !== null}
        onOpenChange={(o) => !o && busy !== 'switch' && setConfirm(null)}
        title={t(confirm ? 'season.active.confirmOn.title' : 'season.active.confirmOff.title')}
        body={t(confirm ? 'season.active.confirmOn.body' : 'season.active.confirmOff.body')}
        confirmLabel={t(confirm ? 'season.active.confirmOn.action' : 'season.active.confirmOff.action')}
        destructive={confirm === false}
        loading={busy === 'switch'}
        onConfirm={() => confirm !== null && void toggle(confirm)}
      />
    </>
  );
}
