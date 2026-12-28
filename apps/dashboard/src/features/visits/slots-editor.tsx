'use client';

import { Plus, Trash } from '@phosphor-icons/react';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useState } from 'react';
import { BackButton } from '@/components/shell/back-button';
import { PageHeader } from '@/components/shell/page-header';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { DatePicker } from '@/components/ui/date-picker';
import { FormField, TextInput } from '@/components/ui/form-field';
import { FormSection } from '@/components/ui/form-section';
import { Notice } from '@/components/ui/notice';
import { Skeleton } from '@/components/ui/skeleton';
import { StateCard } from '@/components/ui/state-card';
import { Switch } from '@/components/ui/switch';
import { toast } from '@/components/ui/toast';
import { fieldErrors } from '@/features/catalog/client';
import { Link } from '@/i18n/navigation';
import { longDay, weekdays } from '@/lib/calendar';
import { addDays, riyadhToday, slotTime } from '@/lib/date';
import { ApiError, failedState, NOT_IMPLEMENTED, panelFetch } from '@/lib/panel-fetch';
import { dayRuleErrors, SLOTS_MAX } from './route-schemas';
import { VISITS_NOT_ENABLED, VISITS_URL, VisitsTabs } from './parts';
import type { DayRule, Overrides, Slot, Weekday } from './types';

/** The weekdays from Saturday, as the calendar and lib/calendar's `weekdays`. */
const WEEK: Weekday[] = ['sat', 'sun', 'mon', 'tue', 'wed', 'thu', 'fri'];
/** How far ahead a date override goes (visits.md §5.3 `bookingHorizonDays`, default 30). */
const HORIZON = 30;
const URL = '/api/vendor/visits/overrides';

type Row = { start: string; end: string; capacity: string };
/** The open editor: a weekday's, a listed date's, or a new date's (`date` ''). */
type Editing = { kind: 'weekday'; weekday: Weekday } | { kind: 'date'; date: string; isNew: boolean };
const keyOf = (e: Editing) => (e.kind === 'weekday' ? e.weekday : e.date || 'new');

/** «المواعيد»: the store's weekday and date overrides over the platform's default slots (visits.md §3.6). No Figma frame. */
export function SlotsEditor() {
  const t = useTranslations('visits');
  const ts = useTranslations('state');
  const locale = useLocale();
  const [data, setData] = useState<Overrides | 'loading' | 'error' | 'denied' | 'soon' | 'off'>('loading');
  const [editing, setEditing] = useState<Editing | null>(null);
  const [date, setDate] = useState('');
  const [closed, setClosed] = useState(false);
  const [rows, setRows] = useState<Row[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const today = riyadhToday();

  const load = useCallback(async () => {
    setData('loading');
    try {
      setData(await panelFetch<Overrides>('vendor', URL));
    } catch (e) {
      setData(e instanceof ApiError && e.code === VISITS_NOT_ENABLED ? 'off' : failedState(e));
    }
  }, []);
  useEffect(() => void load(), [load]);

  const header = (
    <>
      <PageHeader breadcrumb={t('slots.breadcrumb')} title={t('slots.title')} />
      <VisitsTabs current="slots" />
    </>
  );
  if (typeof data !== 'object') {
    return (
      <>
        {header}
        {data === 'loading' && (
          <div role="status" aria-label={ts('loading')} className="flex w-full max-w-[1100px] flex-col gap-s24">
            <Skeleton className="h-[480px]" />
            <Skeleton className="h-[200px]" />
          </div>
        )}
        {data === 'error' && <StateCard kind="error" title={ts('error.title')} body={ts('error.body')} action={<Button onClick={() => void load()}>{ts('error.action')}</Button>} />}
        {data === 'denied' && <StateCard kind="denied" title={ts('denied.title')} body={ts('denied.body')} action={<BackButton label={ts('denied.action')} panel="vendor" />} />}
        {data === 'soon' && <StateCard kind="soon" title={ts('soon.title')} body={ts('soon.body')} />}
        {data === 'off' && <StateCard kind="denied" title={t('off.title')} body={t('off.body')} action={<Link href={`${VISITS_URL}/settings`} className={buttonVariants({ variant: 'secondary' })}>{t('off.action')}</Link>} />}
      </>
    );
  }

  const o = data;
  const names = weekdays(locale, 'long');
  const dayName = (w: Weekday) => names[WEEK.indexOf(w)]!;
  const slotsText = (rule: DayRule) =>
    rule.closed ? t('slots.closed') : rule.slots.length === 0 ? t('slots.noSlots') : rule.slots.map((s) => t('slots.slot', { start: slotTime(s.start, locale), end: slotTime(s.end, locale), capacity: s.capacity })).join(locale === 'en' ? ', ' : '، ');

  function edit(e: Editing, rule: DayRule) {
    setEditing(e);
    setDate(e.kind === 'date' ? e.date : '');
    setClosed(rule.closed);
    setRows(rule.slots.map((s) => ({ start: s.start, end: s.end, capacity: String(s.capacity) })));
    setErrors([]);
  }

  /** Writes or clears one override; the answer is the whole overrides object (§5.3). */
  async function send(e: Editing, method: 'PUT' | 'DELETE', done: string) {
    const url = e.kind === 'weekday' ? `${URL}/weekdays/${e.weekday}` : `${URL}/dates/${method === 'PUT' ? date : e.date}`;
    let body: DayRule | undefined;
    if (method === 'PUT') {
      const slots: Slot[] = closed ? [] : rows.map((r) => ({ start: r.start, end: r.end, capacity: Number(r.capacity) }));
      const found = dayRuleErrors({ closed, slots });
      if (e.kind === 'date' && (!date || date < today || date > addDays(today, HORIZON))) found.unshift('date');
      else if (e.kind === 'date' && e.isNew && o.dates.some((d) => d.date === date)) found.unshift('taken');
      if (found.length) return setErrors(found);
      body = { closed, slots };
    }
    setBusy(`${keyOf(e)}:${method}`);
    try {
      setData(await panelFetch<Overrides>('vendor', url, { method, ...(body && { body: JSON.stringify(body) }) }));
      setEditing(null);
      toast('success', done);
    } catch (err) {
      const code = err instanceof ApiError ? err.code : '';
      const fields = fieldErrors(err);
      if (fields && method === 'PUT') setErrors(fields.date ? ['date'] : ['server']);
      else if (code === VISITS_NOT_ENABLED) setData('off');
      else toast('error', code === NOT_IMPLEMENTED ? ts('soon.toast') : (err instanceof ApiError && err.serverMessage) || t('failed'));
    } finally {
      setBusy(null);
    }
  }

  const editor = (e: Editing, reset?: { label: string; done: string }) => (
    <div className="flex flex-col gap-s16 rounded-md border border-line bg-sand/40 p-s16">
      {e.kind === 'date' && e.isNew && (
        <FormField label={t('slots.dates.date')}>
          {({ id, describedBy }) => <DatePicker id={id} field value={date} min={today} invalid={errors.includes('date') || errors.includes('taken')} aria-describedby={describedBy} onChange={(d) => (setDate(d), setErrors([]))} />}
        </FormField>
      )}
      <Switch label={t('slots.closedSwitch')} checked={closed} onChange={(c) => (setClosed(c), setErrors([]))} />
      {!closed && (
        <ol className="flex flex-col gap-s12">
          {rows.map((r, i) => (
            <li key={i} className="grid grid-cols-[1fr_1fr_1fr_auto] items-end gap-s12 max-sm:grid-cols-2">
              {(['start', 'end'] as const).map((k) => (
                <FormField key={k} label={t(`slots.${k}`)}>
                  {({ id }) => <TextInput id={id} type="time" step={900} dir="ltr" value={r[k]} onChange={(ev) => (setRows(rows.map((x, j) => (j === i ? { ...x, [k]: ev.target.value } : x))), setErrors([]))} />}
                </FormField>
              ))}
              <FormField label={t('slots.capacity')}>
                {({ id }) => <TextInput id={id} inputMode="numeric" maxLength={3} value={r.capacity} onChange={(ev) => (setRows(rows.map((x, j) => (j === i ? { ...x, capacity: ev.target.value } : x))), setErrors([]))} />}
              </FormField>
              <Button variant="ghost" className="px-s12" aria-label={t('slots.remove', { n: i + 1 })} onClick={() => setRows(rows.filter((_, j) => j !== i))}>
                <Trash size={20} aria-hidden />
              </Button>
            </li>
          ))}
        </ol>
      )}
      {!closed && rows.length < SLOTS_MAX && (
        <Button variant="secondary" size="S" className="self-start" onClick={() => setRows([...rows, { start: '', end: '', capacity: '' }])}>
          <Plus size={16} aria-hidden />
          {t('slots.add')}
        </Button>
      )}
      {errors.length > 0 && (
        <ul role="alert" className="flex flex-col gap-s4 text-body-m text-danger">
          {errors.map((k) => <li key={k}>{k === 'taken' ? t('slots.dates.taken') : t(`slots.errors.${k}`)}</li>)}
        </ul>
      )}
      <div className="flex flex-wrap gap-s12">
        <Button loading={busy === `${keyOf(e)}:PUT`} disabled={busy !== null} onClick={() => void send(e, 'PUT', t('slots.saved'))}>{t('slots.save')}</Button>
        <Button variant="secondary" disabled={busy !== null} onClick={() => setEditing(null)}>{t('slots.cancel')}</Button>
        {reset && <Button variant="ghost" loading={busy === `${keyOf(e)}:DELETE`} disabled={busy !== null} onClick={() => void send(e, 'DELETE', reset.done)}>{reset.label}</Button>}
      </div>
    </div>
  );
  const open = (e: Editing) => editing !== null && keyOf(editing) === keyOf(e) && editing.kind === e.kind;

  return (
    <>
      {header}
      <FormSection title={t('slots.weekdays.title')} body={t('slots.weekdays.body')}>
        <ul className="flex flex-col">
          {WEEK.map((w) => {
            const own = o.weekdays.find((x) => x.weekday === w);
            const rule: DayRule = own ?? { closed: false, slots: o.defaults[w] ?? [] };
            const e: Editing = { kind: 'weekday', weekday: w };
            return (
              <li key={w} className="flex flex-col gap-s12 border-b border-line py-s12 last:border-b-0">
                <div className="flex flex-wrap items-center gap-s12">
                  <div className="flex min-w-0 flex-1 flex-col gap-s4">
                    <span className="flex flex-wrap items-center gap-s8 text-label-l text-ink">
                      {dayName(w)}
                      <Badge type={own ? 'brand' : 'neutral'}>{own ? t('slots.custom') : t('slots.default')}</Badge>
                    </span>
                    <span className="text-body-m text-ink-2">{slotsText(rule)}</span>
                  </div>
                  {!open(e) && <Button variant="secondary" size="S" disabled={busy !== null} onClick={() => edit(e, rule)}>{t('slots.edit')}</Button>}
                </div>
                {open(e) && editor(e, own && { label: t('slots.reset'), done: t('slots.resetDone', { day: dayName(w) }) })}
              </li>
            );
          })}
        </ul>
      </FormSection>

      <FormSection title={t('slots.dates.title')} body={t('slots.dates.body')}>
        {o.dates.length === 0 && !(editing?.kind === 'date' && editing.isNew) && <p className="text-body-m text-ink-2">{t('slots.dates.empty')}</p>}
        <ul className="flex flex-col">
          {o.dates.map((d) => {
            const e: Editing = { kind: 'date', date: d.date, isNew: false };
            return (
              <li key={d.date} className="flex flex-col gap-s12 border-b border-line py-s12 last:border-b-0">
                <div className="flex flex-wrap items-center gap-s12">
                  <div className="flex min-w-0 flex-1 flex-col gap-s4">
                    <span className="text-label-l text-ink">{longDay(d.date, locale)}</span>
                    <span className="text-body-m text-ink-2">{slotsText(d)}</span>
                  </div>
                  {!open(e) && (
                    <>
                      <Button variant="secondary" size="S" disabled={busy !== null} onClick={() => edit(e, d)}>{t('slots.edit')}</Button>
                      <Button variant="ghost" size="S" loading={busy === `${d.date}:DELETE`} disabled={busy !== null} onClick={() => void send(e, 'DELETE', t('slots.dates.removed', { day: longDay(d.date, locale) }))}>{t('slots.dates.remove')}</Button>
                    </>
                  )}
                </div>
                {d.keptBookings > 0 && <Notice text={t('slots.dates.kept', { n: d.keptBookings })} role="status" />}
                {open(e) && editor(e)}
              </li>
            );
          })}
        </ul>
        {editing?.kind === 'date' && editing.isNew ? (
          editor(editing)
        ) : (
          <Button variant="secondary" className="self-start" disabled={busy !== null} onClick={() => edit({ kind: 'date', date: '', isNew: true }, { closed: true, slots: [] })}>
            <Plus size={16} aria-hidden />
            {t('slots.dates.add')}
          </Button>
        )}
      </FormSection>
    </>
  );
}
