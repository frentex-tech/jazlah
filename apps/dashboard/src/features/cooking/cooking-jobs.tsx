'use client';

import { Chip } from '@/components/ui/chip';
import type { ColumnDef } from '@tanstack/react-table';
import { notFound, useSearchParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackButton } from '@/components/shell/back-button';
import { PageHeader } from '@/components/shell/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { DataTable } from '@/components/ui/data-table';
import { DatePicker } from '@/components/ui/date-picker';
import { Select } from '@/components/ui/select';
import { FormField, InputField } from '@/components/ui/form-field';
import { Notice } from '@/components/ui/notice';
import { PhoneInput } from '@/components/ui/phone-input';
import { RowLink } from '@/components/ui/row-link';
import { Skeleton } from '@/components/ui/skeleton';
import { StateCard } from '@/components/ui/state-card';
import { toast } from '@/components/ui/toast';
import { fmt, utc } from '@/lib/calendar';
import { csvTime, downloadCsv } from '@/lib/csv';
import { addDays, riyadhToday } from '@/lib/date';
import { ApiError, NOT_IMPLEMENTED, panelFetch, PERMISSION_DENIED } from '@/lib/panel-fetch';
import { toE164 } from '@/lib/phone';
import { cn } from '@/lib/utils';
import { lateOf, STATUS_TONE } from '@/features/kitchen-board/types';
import { failedOf } from '@/features/kitchens/client';
import { riyadhClock } from '@/features/kitchens/time';
import { isDate } from '@/features/operations/schema';
import { SlotField } from '@/features/orders/slot-field';
import type { DayOption, Order } from '@/features/orders/types';
import { Link } from '@/i18n/navigation';
import {
  type AdminCookingJob, type AdminCookingJobPage, type Candidate, type CandidateList, COURIER_NAME, type CookingSummary, dueDay, itemSummary,
  KPI_ORDER, MEAT_AT_KITCHEN, meatSentErrors, type RescheduleBody, type RescheduleDayList, rowActions,
} from './types';

/** Today and the next three days, as the frame's day tabs. */
const DAYS = 4;
const KPI_TEXT = { danger: 'text-danger', warning: 'text-warning', info: 'text-info', success: 'text-success-text' } as const;

/** «الجمعة 13 نوفمبر» / «Friday 13 November» (no comma, as the frame): a `YYYY-MM-DD` calendar day, no time zone involved. */
const dayLabel = (date: string, locale: string, withMonth = true) =>
  fmt(locale, { weekday: 'long', day: 'numeric', ...(withMonth && { month: 'long' }) }).format(utc(date)).replace('،', '');

type Load<T> = T | 'loading' | 'error' | 'denied' | 'soon' | 'off';
/** A dialog's call refused for the whole page: the role lost the area, or the `kitchens` flag went off. */
type Blocked = (b: 'denied' | 'off') => void;

/**
 * KIT-DSH-1: «مهام الطبخ» (253:97310; states 253:97631 loading, 253:97704 empty, 253:97780 error, 253:97857 denied), on
 * the kitchens contract §5.7. Contract differences from the frame: «إعادة إسناد» only until the meat leaves (§3), so
 * received and cooking rows show «عرض الطلب»; the order number is the real `JZ-…` number.
 */
export function CookingJobs() {
  const t = useTranslations('kitchens.cooking');
  const tk = useTranslations('kitchens');
  const tf = useTranslations('kitchen.finished');
  const ts = useTranslations('state');
  const locale = useLocale();
  const lang = locale === 'en' ? 'en' : 'ar';
  const [today, setToday] = useState(riyadhToday);
  // `?date=YYYY-MM-DD` (the order's «فتح في مهام الطبخ»): that day's jobs, even past the four tabs.
  const asked = useSearchParams().get('date');
  const [day, setDay] = useState(() => (asked && isDate(asked) ? asked : today));
  const [summary, setSummary] = useState<Load<CookingSummary>>('loading');
  const [paging, setPaging] = useState<{ key: string; cursors: (string | undefined)[] }>({ key: '', cursors: [undefined] });
  const [data, setData] = useState<Load<{ rows: AdminCookingJob[]; next: string | null }>>('loading');
  const [picking, setPicking] = useState<AdminCookingJob | null>(null);
  const [sending, setSending] = useState<AdminCookingJob | null>(null);
  const [moving, setMoving] = useState<AdminCookingJob | null>(null);
  const [opening, setOpening] = useState(false);

  const cursors = paging.key === day ? paging.cursors : [undefined];
  const setCursors = (next: (string | undefined)[]) => setPaging({ key: day, cursors: next });
  const cursor = cursors[cursors.length - 1];
  const latest = useRef(0);
  const load = useCallback(async () => {
    const req = ++latest.current;
    setData('loading');
    try {
      const p = await panelFetch<AdminCookingJobPage>('admin', `/api/admin/cooking-jobs?${new URLSearchParams({ date: day, ...(cursor && { cursor }) })}`);
      if (req === latest.current) setData({ rows: p.items, next: p.nextCursor });
    } catch (e) {
      if (req === latest.current) setData(failedOf(e));
    }
  }, [day, cursor]);
  useEffect(() => void load(), [load]);
  const latestSummary = useRef(0);
  // Not reset to loading: the tabs keep their counts while the next day's figures load (the KPIs wait for `date`).
  const loadSummary = useCallback(() => {
    const req = ++latestSummary.current;
    panelFetch<CookingSummary>('admin', `/api/admin/cooking-jobs/summary?${new URLSearchParams({ date: day })}`).then(
      (s) => req === latestSummary.current && setSummary(s),
      (e) => req === latestSummary.current && setSummary(failedOf(e)),
    );
  }, [day]);
  useEffect(loadSummary, [loadSummary]);
  const reload = () => { void load(); loadSummary(); };
  const block: Blocked = (b) => setData(b);

  // Past Riyadh midnight: back on the page, «اليوم» moves to the new day (and the list with it when it showed today).
  const days = useRef({ day, today });
  days.current = { day, today };
  useEffect(() => {
    const check = () => {
      const now = riyadhToday();
      if (document.hidden || now === days.current.today) return;
      if (days.current.day === days.current.today) setDay(now);
      setToday(now);
    };
    window.addEventListener('focus', check);
    document.addEventListener('visibilitychange', check);
    return () => {
      window.removeEventListener('focus', check);
      document.removeEventListener('visibilitychange', check);
    };
  }, []);

  const ln = useCallback((n: { ar: string; en: string }) => n[lang], [lang]);
  const due = useCallback((iso: string) => {
    const time = riyadhClock(iso, locale);
    const d = dueDay(iso, today);
    return d === 'other' ? t('due.other', { day: dayLabel(riyadhToday(new Date(iso)), locale, false), time }) : t(`due.${d}`, { time });
  }, [locale, today, t]);

  const columns = useMemo<ColumnDef<AdminCookingJob, unknown>[]>(
    () => [
      {
        id: 'order',
        header: t('cols.order'),
        meta: { width: 130, skeleton: 80 },
        cell: ({ row: { original: j } }) => <RowLink href={`/admin/orders/${j.orderId}`} dir="ltr" className="inline-flex min-h-11 items-center text-label-m text-ember">{j.orderNumber}</RowLink>,
      },
      {
        id: 'dish',
        header: t('cols.dish'),
        meta: { width: 160, skeleton: 90 },
        cell: ({ row: { original: j } }) => {
          const s = itemSummary(j.items, lang);
          return (
            <span className="flex min-w-0 items-center gap-s4">
              <span className="truncate text-label-m text-ink">{s.name}</span>
              {s.more > 0 && <span className="text-caption text-ink-2">{t('more', { count: s.more })}</span>}
              <span dir="ltr" className="text-caption text-ink-2">× {j.quantity}</span>
            </span>
          );
        },
      },
      { id: 'people', header: t('cols.people'), meta: { width: 90, skeleton: 60 }, cell: ({ row }) => t('people', { count: row.original.servings }) },
      {
        id: 'kitchen',
        header: t('cols.kitchen'),
        meta: { width: 140, skeleton: 90 },
        cell: ({ row: { original: j } }) => (j.kitchen ? ln(j.kitchen.name) : <span className="text-danger">{t('unassignedKitchen')}</span>),
      },
      { id: 'due', header: t('cols.due'), meta: { width: 140, skeleton: 80 }, cell: ({ row }) => due(row.original.dueAt) },
      {
        id: 'status',
        header: t('cols.status'),
        meta: { width: 170, skeleton: 90 },
        // F-10: the kitchen's lateness as the kitchen panel's «المنتهية» tab shows it (`lateMinutes`, null until ready).
        cell: ({ row: { original: j } }) => {
          const late = lateOf(j);
          return (
            <span className="flex flex-wrap gap-s4">
              <Badge type={STATUS_TONE[j.status]}>{t(`statuses.${j.status}`)}</Badge>
              {late.key === 'late' ? <Badge type="warning">{tf('late', { count: late.count })}</Badge> : late.key === 'onTime' && <Badge type="success">{tf('onTime')}</Badge>}
            </span>
          );
        },
      },
      {
        id: 'actions',
        header: t('cols.actions'),
        meta: { width: 254, skeleton: 90 },
        cell: ({ row: { original: j } }) => (
          <span className="flex min-w-0 flex-wrap items-center gap-x-s8 gap-y-s4">
            {rowActions(j.status).map((a) =>
              a === 'assign' ? (
                <Button key={a} size="S" className="min-h-11" onClick={() => setPicking(j)}>{t('actions.assign')}</Button>
              ) : a === 'meatSent' ? (
                <Button key={a} size="S" className="min-h-11" variant="secondary" onClick={() => setSending(j)}>{t('actions.meatSent')}</Button>
              ) : a === 'reassign' ? (
                <button key={a} type="button" className="inline-flex min-h-11 items-center text-label-m text-ember" onClick={() => setPicking(j)}>{t('actions.reassign')}</button>
              ) : a === 'reschedule' ? (
                <button key={a} type="button" className="inline-flex min-h-11 items-center text-label-m text-ember" onClick={() => setMoving(j)}>{t('actions.reschedule')}</button>
              ) : (
                <RowLink key={a} href={`/admin/orders/${j.orderId}`} className="inline-flex min-h-11 items-center text-label-m text-ember">{t('actions.view')}</RowLink>
              ),
            )}
          </span>
        ),
      },
    ],
    [t, tf, lang, ln, due],
  );

  // «إسناد يدوي»: the picker of the day's first unassigned job (there is no bulk assignment).
  async function openFirst() {
    if (opening) return;
    setOpening(true);
    try {
      const p = await panelFetch<AdminCookingJobPage>('admin', `/api/admin/cooking-jobs?${new URLSearchParams({ date: day, status: 'unassigned', limit: '1' })}`);
      if (p.items[0]) setPicking(p.items[0]);
      else loadSummary();
    } catch (e) {
      const f = failedOf(e);
      if (f === 'denied' || f === 'off') block(f);
      else toast('error', e instanceof ApiError && e.code === NOT_IMPLEMENTED ? ts('soon.toast') : ts('error.body'));
    } finally {
      setOpening(false);
    }
  }

  function exportCsv() {
    if (typeof data !== 'object') return;
    const cols = ['order', 'dish', 'people', 'kitchen', 'due', 'status'] as const;
    downloadCsv(`jazla-cooking-jobs-${day}.csv`, [
      cols.map((c) => t(`cols.${c}`)),
      ...data.rows.map((j) => [
        j.orderNumber, j.items.map((i) => `${ln(i.dish.name)} × ${i.quantity}`).join(' + '), j.servings,
        j.kitchen ? ln(j.kitchen.name) : t('unassignedKitchen'), csvTime(j.dueAt), t(`statuses.${j.status}`),
      ]),
    ]);
  }

  const shown = typeof summary === 'object' ? summary : null;
  const kpis = shown?.date === day ? shown.kpis : null;
  const tabs = Array.from({ length: DAYS }, (_, i) => addDays(today, i)).map((date) => ({ date, count: shown ? (shown.days.find((d) => d.date === date)?.count ?? 0) : null }));
  const tabLabel = (d: string) => (d === today ? t('today', { day: dayLabel(d, locale) }) : d === addDays(today, 1) ? t('tomorrow') : dayLabel(d, locale, false));
  const blocked = data === 'denied' || summary === 'denied' ? 'denied' : data === 'soon' || summary === 'soon' ? 'soon' : null;
  const empty = typeof data === 'object' && data.rows.length === 0 && cursors.length === 1 && !data.next;
  const noKitchen = shown?.date === day ? shown.noKitchen : null;

  if (data === 'off' || summary === 'off') notFound();
  return (
    <>
      <PageHeader
        breadcrumb={t('breadcrumb')}
        title={t('titleOn', { day: dayLabel(day, locale) })}
        actions={
          <>
            {/* The way back to the kitchens list (the shell has no «المطابخ» item, as in Figma). */}
            <Link href="/admin/kitchens" className="inline-flex min-h-11 items-center text-label-m text-ember">{tk('title')}</Link>
            {!blocked && (
              <>
                <Button loading={opening} disabled={!kpis?.unassigned} onClick={() => void openFirst()}>{t('assign')}</Button>
                <Button variant="secondary" disabled={typeof data !== 'object' || data.rows.length === 0} onClick={exportCsv}>{t('export')}</Button>
              </>
            )}
          </>
        }
      />
      {blocked === 'denied' ? (
        <StateCard kind="denied" title={ts('denied.title')} body={ts('denied.body')} action={<BackButton label={ts('denied.action')} panel="admin" />} />
      ) : blocked === 'soon' ? (
        <StateCard kind="soon" title={ts('soon.title')} body={ts('soon.body')} />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-s8">
            <div role="group" aria-label={t('daysLabel')} className="flex flex-wrap gap-s8">
              {tabs.map(({ date: d, count }) => (
                <Chip key={d} type="button" onClick={() => setDay(d)}
                  selected={d === day} className="h-11 gap-s8">
                  {tabLabel(d)}
                  {count !== null && <span className={cn('min-w-5 rounded-sm px-s4 text-caption tabular-nums', d === day ? 'bg-gold text-ink' : 'bg-sand text-ink-2')}>{count}</span>}
                </Chip>
              ))}
            </div>
            {/* F-5: any other day (bookings reach 14 days ahead); the title names the day shown. */}
            <DatePicker aria-label={t('pickDay')} placeholder={t('pickDay')} value={tabs.some((x) => x.date === day) ? '' : day} onChange={(d) => d && setDay(d)} className="w-auto min-w-[160px] shrink-0" />
          </div>
          <div role="group" aria-label={t('kpi.label')} className="grid w-full grid-cols-2 gap-s12 border-b border-line pb-s16 tabular-nums md:grid-cols-4">
            {KPI_ORDER.map(({ key, tone }) => (
              <section key={key} aria-label={t(`kpi.${key}`)} className="flex min-w-0 flex-col gap-s4">
                <h2 className="text-body-m text-ink-2">{t(`kpi.${key}`)}</h2>
                {kpis ? <p className={cn('text-h1', KPI_TEXT[tone as keyof typeof KPI_TEXT])}>{kpis[key]}</p> : summary === 'error' ? <p className="text-h1 text-muted">—</p> : <Skeleton className="h-8 w-20" />}
              </section>
            ))}
          </div>
          {noKitchen && noKitchen.count > 0 && (
            <Notice role="status" text={t('noKitchen', { count: noKitchen.count, time: noKitchen.assignBy ? riyadhClock(noKitchen.assignBy, locale) : '' })} />
          )}
          {data === 'error' ? (
            <StateCard kind="error" title={ts('error.title')} body={ts('error.body')} action={<Button onClick={reload}>{ts('error.action')}</Button>} />
          ) : empty ? (
            <StateCard kind="orders" title={t('empty.title')} body={t('empty.body')} />
          ) : (
            <DataTable
              mobileLabels={['kitchen']}
              mobileCells={{
                order: 'max-lg:order-1',
                due: 'max-lg:order-2 max-lg:justify-end',
                status: 'max-lg:order-3 max-lg:col-span-2',
                dish: 'max-lg:order-4',
                people: 'max-lg:order-5 max-lg:justify-end',
                kitchen: 'max-lg:order-6 max-lg:col-span-2',
                actions: 'max-lg:order-7 max-lg:col-span-2',
              }}
              inset
              tall
              label={t('title')}
              columns={columns}
              data={typeof data === 'object' ? data.rows : []}
              status={data === 'loading' ? 'loading' : 'ready'}
              loadingRows={7}
              hasPrev={cursors.length > 1}
              hasNext={typeof data === 'object' && !!data.next}
              onPrev={() => setCursors(cursors.slice(0, -1))}
              onNext={() => typeof data === 'object' && data.next && setCursors([...cursors, data.next])}
            />
          )}
        </>
      )}
      {picking && <AssignDialog job={picking} onClose={() => setPicking(null)} onChanged={reload} onBlocked={block} />}
      {sending && <MeatSentDialog job={sending} onClose={() => setSending(null)} onChanged={reload} onBlocked={block} />}
      {moving && <RescheduleDialog job={moving} onClose={() => setMoving(null)} onChanged={reload} onBlocked={block} />}
    </>
  );
}

const ASSIGN_ERRORS = ['KITCHEN_FULL', 'KITCHEN_PAUSED', 'KITCHEN_ZONE_NOT_SERVED', 'KITCHEN_DISH_NOT_COOKED', 'COOKING_JOB_TRANSITION_NOT_ALLOWED'] as const;

/** «إسناد لمطبخ» / «إعادة إسناد»: the job's candidates; unavailable kitchens show why and cannot be chosen. */
function AssignDialog({ job, onClose, onChanged, onBlocked }: { job: AdminCookingJob; onClose: () => void; onChanged: () => void; onBlocked: Blocked }) {
  const t = useTranslations('kitchens.cooking.picker');
  const ts = useTranslations('state');
  const lang = useLocale() === 'en' ? 'en' : 'ar';
  const [list, setList] = useState<Candidate[] | 'loading' | 'error'>('loading');
  const [chosen, setChosen] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadCandidates = useCallback(() => {
    setList('loading');
    panelFetch<CandidateList>('admin', `/api/admin/cooking-jobs/${job.id}/candidates`).then((c) => setList(c.items), () => setList('error'));
  }, [job.id]);
  useEffect(loadCandidates, [loadCandidates]);

  async function submit() {
    if (saving) return;
    if (!chosen) return setError(t('choose'));
    setSaving(true);
    setError(null);
    try {
      const j = await panelFetch<AdminCookingJob>('admin', `/api/admin/cooking-jobs/${job.id}/assign`, { method: 'POST', body: JSON.stringify({ kitchenId: chosen }) });
      toast('success', t('assigned', { number: j.orderNumber, kitchen: j.kitchen?.name[lang] ?? '' }));
      onClose();
      onChanged();
    } catch (e) {
      const code = e instanceof ApiError ? e.code : '';
      if (code === NOT_IMPLEMENTED) toast('error', ts('soon.toast'));
      else if (code === PERMISSION_DENIED || code === 'FEATURE_DISABLED') {
        onClose();
        onBlocked(code === PERMISSION_DENIED ? 'denied' : 'off');
      } else if ((ASSIGN_ERRORS as readonly string[]).includes(code)) {
        setError(t(`errors.${code as (typeof ASSIGN_ERRORS)[number]}`));
        setChosen(null);
        loadCandidates();
        if (code === 'COOKING_JOB_TRANSITION_NOT_ALLOWED') onChanged();
      } else setError(t('errors.failed'));
    } finally {
      setSaving(false);
    }
  }

  const why = (c: Candidate) =>
    [c.status === 'paused' && 'paused', !c.servesZone && 'zone', !c.cooksDishes && 'dishes', c.remaining < job.quantity && 'full'].filter((x): x is 'paused' | 'zone' | 'dishes' | 'full' => !!x);

  return (
    <ConfirmDialog wide open onOpenChange={(o) => !o && !saving && onClose()} title={t(job.kitchen ? 'reassignTitle' : 'title', { number: job.orderNumber })} body={t('body')}
      confirmLabel={t('confirm')} disabled={!Array.isArray(list) || list.length === 0} loading={saving} onConfirm={() => void submit()}>
      {list === 'loading' ? (
        <div className="flex flex-col gap-s8">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-16 w-full" />)}</div>
      ) : list === 'error' ? (
        <p role="alert" className="text-body-m text-danger">{t('loadFailed')} <button type="button" className="inline-flex min-h-11 items-center text-label-m text-ember" onClick={loadCandidates}>{ts('error.action')}</button></p>
      ) : list.length === 0 ? (
        <p className="text-body-m text-ink-2">{t('none')}</p>
      ) : (
        <div role="radiogroup" aria-label={t('kitchens')} className="flex max-h-[360px] flex-col gap-s8 overflow-y-auto">
          {list.map((c) => {
            const reasons = why(c);
            const disabled = !c.available;
            return (
              <label key={c.kitchenId} className={cn('flex items-center gap-s12 rounded-md border p-s12', chosen === c.kitchenId ? 'border-ember bg-sand' : 'border-line', disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer')}>
                <input type="radio" name="kitchen" aria-invalid={(!!error && !chosen && !disabled) || undefined} aria-describedby={error ? 'kitchen-choice-error' : undefined} value={c.kitchenId} checked={chosen === c.kitchenId} disabled={disabled} onChange={() => { setChosen(c.kitchenId); setError(null); }} className="size-4 accent-ember" />
                <span className="flex min-w-0 flex-1 flex-col gap-s4">
                  <span className="text-label-m text-ink">
                    {c.name[lang]}
                    {job.kitchen?.id === c.kitchenId && <span className="ms-s8 text-caption text-ink-2">{t('current')}</span>}
                  </span>
                  <span className="text-caption text-ink-2">
                    {t('remaining', { count: c.remaining })}
                    {c.distanceKm !== null && ` · ${t('distance', { km: c.distanceKm.toLocaleString('en', { maximumFractionDigits: 1 }) })}`}
                  </span>
                </span>
                {reasons.length > 0 && (
                  <span className="flex flex-wrap justify-end gap-s4">{reasons.map((r) => <Badge key={r} type={r === 'paused' ? 'warning' : 'danger'}>{t(`badges.${r}`)}</Badge>)}</span>
                )}
              </label>
            );
          })}
        </div>
      )}
      {error && <p id="kitchen-choice-error" role="alert" className="text-body-m text-danger">{error}</p>}
    </ConfirmDialog>
  );
}

/** «تم إرسال اللحم»: Jazlah's driver taking the meat to the kitchen (D-3). */
function MeatSentDialog({ job, onClose, onChanged, onBlocked }: { job: AdminCookingJob; onClose: () => void; onChanged: () => void; onBlocked: Blocked }) {
  const t = useTranslations('kitchens.cooking.meatSent');
  const ts = useTranslations('state');
  const lang = useLocale() === 'en' ? 'en' : 'ar';
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [shown, setShown] = useState(false);
  const [saving, setSaving] = useState(false);
  const errors = meatSentErrors(name, phone);

  async function save() {
    setShown(true);
    if (errors.name || errors.phone || saving) return;
    setSaving(true);
    try {
      const j = await panelFetch<AdminCookingJob>('admin', `/api/admin/cooking-jobs/${job.id}/meat-sent`, {
        method: 'POST',
        body: JSON.stringify({ courierName: name.trim(), courierPhone: toE164(phone) }),
      });
      toast('success', t('saved', { number: j.orderNumber }));
      onClose();
      onChanged();
    } catch (e) {
      const code = e instanceof ApiError ? e.code : '';
      if (code === PERMISSION_DENIED || code === 'FEATURE_DISABLED') {
        onClose();
        return onBlocked(code === PERMISSION_DENIED ? 'denied' : 'off');
      }
      toast('error', code === NOT_IMPLEMENTED ? ts('soon.toast') : t(code === 'COOKING_JOB_TRANSITION_NOT_ALLOWED' ? 'transition' : 'failed'));
      if (code === 'COOKING_JOB_TRANSITION_NOT_ALLOWED') {
        onClose();
        onChanged();
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <ConfirmDialog wide open onOpenChange={(o) => !o && !saving && onClose()} title={t('title', { number: job.orderNumber })} body={t('body', { kitchen: job.kitchen?.name[lang] ?? '' })}
      confirmLabel={t('confirm')} loading={saving} onConfirm={() => void save()}>
      <InputField label={t('name')} maxLength={COURIER_NAME.max} value={name} error={shown && errors.name ? t('nameInvalid') : undefined} onChange={(e) => setName(e.target.value)} />
      <PhoneInput label={t('phone')} placeholder="5X XXX XXXX" value={phone} error={shown && errors.phone ? t('phoneInvalid') : undefined} onChange={setPhone} />
    </ConfirmDialog>
  );
}

/** The refusals shown on a field (§5.7): the slot's under the slot field (an Adha job), the rest on the day; any other code is a toast. */
const DAY_ERRORS = ['DAY_FULL', 'DAY_NOT_AVAILABLE', 'VALIDATION_FAILED', 'RESCHEDULE_SAME_DAY', 'ADHA_SLOT_REQUIRED'] as const;
const SLOT_ERRORS: readonly string[] = ['RESCHEDULE_SAME_DAY', 'ADHA_SLOT_REQUIRED'];
type DayError = (typeof DAY_ERRORS)[number];
/** The job moved on, is gone, or another write won (TRANSACTION_CONFLICT): read the row again rather than retry it. */
const STALE: readonly string[] = ['COOKING_JOB_TRANSITION_NOT_ALLOWED', 'NOT_FOUND', 'TRANSACTION_CONFLICT'];

/**
 * «إعادة جدولة» (no frame; the delivery reschedule dialog's pattern): the job and its order move to another Riyadh day,
 * from `unassigned` up to `cooking` (§3, §5.7). The days are the job's own list (GET …/reschedule-days): an available
 * day always passes, a FULL one (no kitchen can take the job) and the other refusals show disabled with the reason
 * (manager decision 2026-12-24). An Eid al-Adha job's days carry their slots: one is picked (SlotField, #131) and sent as
 * `slotId`; no other job sends one. The job keeps its kitchen if it still fits the new day, else moves to another
 * fitting one; it never goes back `unassigned` (D10). The toast shows the answer's status, and the list and the KPIs
 * are read again as after every action here.
 */
function RescheduleDialog({ job, onClose, onChanged, onBlocked }: { job: AdminCookingJob; onClose: () => void; onChanged: () => void; onBlocked: Blocked }) {
  const t = useTranslations('kitchens.cooking.reschedule');
  const tc = useTranslations('kitchens.cooking');
  const td = useTranslations('orderDetail.rescheduleDialog');
  const ts = useTranslations('state');
  const locale = useLocale();
  const current = riyadhToday(new Date(job.dueAt));
  const adha = job.orderType === 'adha';
  const atKitchen = MEAT_AT_KITCHEN.includes(job.status); // §3: the kitchen keeps the job
  const [days, setDays] = useState<DayOption[] | 'loading' | 'error'>('loading');
  const [date, setDate] = useState('');
  const [slotId, setSlotId] = useState('');
  const [ownSlot, setOwnSlot] = useState<string>();
  const [error, setError] = useState<DayError | null>(null);
  const [saving, setSaving] = useState(false);

  /** A refusal for the whole dialog, as the GET and the POST answer it: true when handled (the dialog closed). */
  const refusedAll = useCallback((code: string) => {
    if (code === PERMISSION_DENIED || code === 'FEATURE_DISABLED') {
      onClose();
      onBlocked(code === PERMISSION_DENIED ? 'denied' : 'off');
      return true;
    }
    if (!STALE.includes(code)) return false;
    toast('error', t('transition'));
    onClose();
    onChanged();
    return true;
  }, [onClose, onBlocked, onChanged, t]);
  const readDays = useCallback(() => {
    setDays('loading');
    panelFetch<RescheduleDayList>('admin', `/api/admin/cooking-jobs/${job.id}/reschedule`).then(
      (l) => (setDays(l.items), setDate(''), setSlotId('')),
      (e) => {
        const code = e instanceof ApiError ? e.code : '';
        if (!refusedAll(code)) setDays('error');
      },
    );
  }, [job.id, refusedAll]);
  useEffect(readDays, [readDays]);
  // An Adha job's own slot is its order's `adha.slotId` (not on the job): shown disabled on its own day.
  useEffect(() => {
    if (adha) panelFetch<Order>('admin', `/api/admin/orders/${job.orderId}`).then((o) => setOwnSlot(o.adha?.slotId), () => setOwnSlot(undefined));
  }, [adha, job.orderId]);
  const slots = adha && typeof days === 'object' ? (days.find((d) => d.date === date)?.slots ?? null) : null;

  async function save() {
    if (saving || !date || (slots && !slotId)) return;
    setSaving(true);
    setError(null);
    try {
      const body: RescheduleBody = { date, ...(slots && { slotId }) };
      const j = await panelFetch<AdminCookingJob>('admin', `/api/admin/cooking-jobs/${job.id}/reschedule`, { method: 'POST', body: JSON.stringify(body) });
      const day = dayLabel(riyadhToday(new Date(j.dueAt)), locale);
      toast('success', t('saved', { number: j.orderNumber, day, status: tc(`statuses.${j.status}`) }));
      onClose();
      onChanged();
    } catch (e) {
      const code = e instanceof ApiError ? e.code : '';
      if (refusedAll(code)) return;
      if ((DAY_ERRORS as readonly string[]).includes(code)) {
        // A day or slot that filled up meanwhile: the days are read again, the error stays on the field.
        if (code === 'DAY_FULL' || code === 'DAY_NOT_AVAILABLE') readDays();
        return setError(code as DayError);
      }
      toast('error', (e instanceof ApiError && e.serverMessage) || t('failed'));
    } finally {
      setSaving(false);
    }
  }

  const slotError = error && slots && SLOT_ERRORS.includes(error) ? t(`errors.${error}`) : undefined;
  const dayError = error && !slotError ? t(`errors.${error}`) : undefined;
  const noDay = typeof days === 'object' && !days.some((d) => d.isAvailable);
  return (
    <ConfirmDialog wide open onOpenChange={(o) => !o && !saving && onClose()} title={t('title', { number: job.orderNumber })}
      body={t(adha ? (atKitchen ? 'bodyAdhaAtKitchen' : 'bodyAdha') : atKitchen ? 'bodyAtKitchen' : 'body', { day: dayLabel(current, locale) })} confirmLabel={t('confirm')} loading={saving}
      disabled={!date || (!!slots && !slotId)} onConfirm={() => void save()}>
      {days === 'loading' ? (
        <p role="status" className="text-body-m text-ink-2">{ts('loading')}</p>
      ) : days === 'error' ? (
        <p role="alert" className="text-body-m text-danger">
          {ts('error.body')} <button type="button" className="inline-flex min-h-11 items-center text-label-m text-ember" onClick={readDays}>{ts('error.action')}</button>
        </p>
      ) : (
        <>
          {noDay && <Notice role="status" text={t('noDay')} />}
          <FormField label={t('day')} error={dayError}>
            {({ id, describedBy, invalid }) => (
              <Select id={id} field value={date} aria-describedby={describedBy} invalid={invalid} className="w-full"
                onChange={(e) => { setDate(e.target.value); setSlotId(''); setError(null); }}>
                <option value="" disabled>{t('pick')}</option>
                {days.map((d) => (
                  <option key={d.date} value={d.date} disabled={!d.isAvailable}>
                    {dayLabel(d.date, locale)}
                    {d.reason ? ` (${td(`reasons.${d.reason}`)})` : ''}
                  </option>
                ))}
              </Select>
            )}
          </FormField>
          {slots && <SlotField slots={slots} value={slotId} onChange={(v) => { setSlotId(v); setError(null); }} current={date === current ? ownSlot : undefined} error={slotError} />}
        </>
      )}
    </ConfirmDialog>
  );
}
