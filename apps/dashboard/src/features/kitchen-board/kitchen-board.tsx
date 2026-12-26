'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { BackButton } from '@/components/shell/back-button';
import { PageHeader } from '@/components/shell/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { StateCard } from '@/components/ui/state-card';
import { Tabs } from '@/components/ui/tabs';
import { toast } from '@/components/ui/toast';
import { useAlarm } from '@/features/orders/use-alarm';
import { csvTime, downloadCsv } from '@/lib/csv';
import { riyadhToday } from '@/lib/date';
import { ApiError, failedState, panelFetch, PERMISSION_DENIED } from '@/lib/panel-fetch';
import { FinishedJobs } from './finished-jobs';
import { JobSheet, ltr, PrepCard, useJobLines, useWhen } from './job-sheet';
import { ACTION_KEY, BOARD_COLUMNS, byColumn, COUNT_KEY, PILL, rangeOf, type KitchenAction, type KitchenJob, type KitchenJobList } from './types';

type Tab = 'current' | 'finished';
type Board = KitchenJobList | 'loading' | 'error' | 'denied' | 'soon';
const POLL_MS = 30_000;

/**
 * KIT-DSH-1: «لوحة المطبخ» (131:79506; states 131:79598 loading, 131:79653 empty, 131:79720 error; task details sheet
 * 410:39291; finished tab 410:39150), on contract §5.8. Columns come from the API's `boardColumn` and `counts`; the
 * kitchen never sees customer data. A new job in «جديد» plays the board's chime until its sheet is opened.
 */
export function KitchenBoard() {
  const t = useTranslations('kitchen');
  const ts = useTranslations('state');
  const locale = useLocale();
  const when = useWhen();
  const lines = useJobLines();
  const [tab, setTab] = useState<Tab>('current');
  const [disabled, setDisabled] = useState(false);
  // Always today: the range is today and the next six days, so it already holds tomorrow (rolled forward past midnight).
  const [start, setStart] = useState(riyadhToday);
  const range = rangeOf(start);
  const [checkedAt, setCheckedAt] = useState(0);
  const [data, setData] = useState<Board>('loading');
  const [selected, setSelected] = useState<KitchenJob | null>(null);
  const shownJob = useRef<KitchenJob | null>(null); // the sheet's job for `load`, set with the state (no stale toast)
  const pick = useCallback((j: KitchenJob | null) => {
    shownJob.current = j;
    setSelected(j);
  }, []);
  const [busy, setBusy] = useState(false);
  const [printing, setPrinting] = useState<KitchenJob[] | null>(null);
  const { ringing, ring, ack } = useAlarm((o) => ({ title: t('notification.title'), body: t('notification.body', { number: ltr(o.number) }) }));

  // shortcut: polling every 30 s instead of the kitchen:{id} socket room (§7 `kitchen.job.assigned`), upgrade when the
  // orders socket relay (features/orders/socket-relay.ts) gains a kitchen audience and an SSE route for it.
  const seen = useRef<Set<string> | null>(null);
  const rung = useRef(ringing);
  rung.current = ringing;
  const latest = useRef(0);
  const load = useCallback(
    async (silent = false) => {
      const req = ++latest.current;
      if (!silent) setData('loading');
      try {
        const list = await panelFetch<KitchenJobList>('kitchen', `/api/kitchen/jobs?${new URLSearchParams(rangeOf(start))}`);
        if (req !== latest.current) return;
        const fresh = list.items.filter((j) => j.boardColumn === 'new');
        if (seen.current) for (const j of fresh) if (!seen.current.has(j.id)) ring({ id: j.id, number: j.orderNumber });
        seen.current = new Set([...(seen.current ?? []), ...fresh.map((j) => j.id)]);
        // A ringing job that left «جديد» (cancelled, reassigned, moved on) stops ringing.
        for (const r of rung.current) if (!fresh.some((j) => j.id === r.id)) ack(r.id);
        const open = shownJob.current;
        if (open && !list.items.some((j) => j.id === open.id)) {
          pick(null);
          toast('warning', t('details.moved'));
        }
        setCheckedAt(Date.now());
        setData(list);
      } catch (e) {
        if (req !== latest.current) return;
        if (e instanceof ApiError && e.code === 'FEATURE_DISABLED') setDisabled(true);
        else if (!silent) setData(failedState(e));
      }
    },
    [start, ring, ack, pick, t],
  );
  useEffect(() => {
    seen.current = null; // a new range rings nothing on its first read
    ack();
    void load();
  }, [load, ack]);
  useEffect(() => {
    if (tab !== 'current') return;
    // No polling while the browser tab is hidden; one read on coming back (a job assigned meanwhile still rings).
    // Past Riyadh midnight the range starts on the new day instead (its first read rings nothing).
    const poll = () => {
      if (document.hidden) return;
      const now = riyadhToday();
      if (now !== start) setStart(now);
      else void load(true);
    };
    const id = setInterval(poll, POLL_MS);
    document.addEventListener('visibilitychange', poll);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', poll);
    };
  }, [tab, load, start]);

  const items = typeof data === 'object' ? data.items : [];
  const off = useCallback(() => setDisabled(true), []); // stable: FinishedJobs' load depends on it
  const open = (j: KitchenJob) => {
    ack(j.id);
    pick(j);
  };
  const current = selected && (items.find((j) => j.id === selected.id) ?? selected);

  async function act(j: KitchenJob, action: KitchenAction) {
    if (busy) return;
    setBusy(true);
    try {
      const answer = await panelFetch<KitchenJob>('kitchen', `/api/kitchen/jobs/${j.id}/${action}`, { method: 'POST' });
      pick(answer);
      setData((d) => (typeof d === 'object' ? { ...d, items: d.items.map((x) => (x.id === answer.id ? answer : x)) } : d));
      const done = ACTION_KEY[action];
      if (done) toast('success', t(`details.done.${done}`));
    } catch (e) {
      const code = e instanceof ApiError ? e.code : '';
      if (code === 'FEATURE_DISABLED') setDisabled(true);
      else if (code === 'COOKING_JOB_TRANSITION_NOT_ALLOWED') toast('warning', t('details.changed'));
      else if (code === 'NOT_FOUND') {
        pick(null);
        toast('warning', t('details.moved'));
      } else if (code === PERMISSION_DENIED) {
        pick(null);
        setData('denied');
      }
      else toast('error', t('details.failed'));
    } finally {
      setBusy(false);
      void load(true); // the counts move with the answer
    }
  }

  const print = (jobs: KitchenJob[]) => {
    flushSync(() => setPrinting(jobs));
    window.print();
    setPrinting(null);
  };
  // «طباعة بطاقات التحضير»: the jobs still to cook or hand over, not those handed over.
  const printable = items.filter((j) => j.boardColumn && j.boardColumn !== 'handed_over');
  const exportCsv = () =>
    downloadCsv(`jazla-kitchen-${range.from}.csv`, [
      [t('csv.order'), t('csv.dish'), t('csv.quantity'), t('csv.people'), t('csv.due'), t('csv.status'), t('csv.occasion'), t('csv.notes')],
      ...items.map((j) => [
        j.orderNumber, j.items.map((i) => t('card.dish', { dish: i.dish.name[locale === 'en' ? 'en' : 'ar'], count: i.quantity })).join('، '), j.quantity, j.servings,
        csvTime(j.dueAt), t(`status.${j.status}`), j.occasionTypeName?.[locale === 'en' ? 'en' : 'ar'] ?? null, j.customerNotes,
      ]),
    ]);

  if (disabled)
    return (
      <>
        <PageHeader breadcrumb={t('breadcrumb')} title={t('title')} />
        <StateCard kind="soon" title={t('disabled.title')} body={t('disabled.body')} />
      </>
    );

  const ready = typeof data === 'object' && items.length > 0;
  const cols = byColumn(items);
  return (
    <>
      <div className="flex flex-col gap-s16 print:hidden md:gap-s24">
        <PageHeader
          breadcrumb={t('breadcrumb')}
          title={t('title')}
          actions={
            tab === 'current' && data !== 'denied' && data !== 'soon' && (
              <>
                <Button disabled={printable.length === 0} onClick={() => print(printable)}>{t('print')}</Button>
                <Button variant="secondary" disabled={!ready} onClick={exportCsv}>{t('export')}</Button>
              </>
            )
          }
        />
        <div className="flex flex-wrap items-center gap-s12">
          <Tabs label={t('tabsLabel')} value={tab} onChange={setTab} controls="kitchen-panel" idPrefix="kitchen-tab"
            tabs={(['current', 'finished'] as const).map((key) => ({ key, label: t(`tabs.${key}`) }))} />        </div>
        <div id="kitchen-panel" role="tabpanel" aria-labelledby={`kitchen-tab-${tab}`} className="flex w-full flex-col gap-s16">
          {tab === 'finished' ? (
            <FinishedJobs onDisabled={off} />
          ) : data === 'denied' ? (
            <StateCard kind="denied" title={ts('denied.title')} body={ts('denied.body')} action={<BackButton label={ts('denied.action')} panel="kitchen" />} />
          ) : data === 'soon' ? (
            <StateCard kind="soon" title={ts('soon.title')} body={ts('soon.body')} />
          ) : data === 'error' ? (
            <StateCard kind="error" title={ts('error.title')} body={ts('error.body')} action={<Button onClick={() => void load()}>{ts('error.action')}</Button>} />
          ) : data !== 'loading' && items.length === 0 ? (
            <StateCard kind="orders" title={t('empty.title')} body={t('empty.body')} />
          ) : (
            <div className="grid w-full grid-cols-1 gap-s16 sm:grid-cols-2 xl:grid-cols-4">
              {BOARD_COLUMNS.map((c) => (
                <section key={c} aria-label={t(`columns.${c}`)} aria-busy={data === 'loading'} className="flex min-w-0 flex-col gap-s12">
                  <div className="flex items-center justify-between border-b border-line pb-s8">
                    <h2 className="text-xl font-bold tabular-nums text-ink">{t(`columns.${c}`)}</h2>
                    {typeof data === 'object' && <span className="text-xl font-bold tabular-nums text-ink-2">{data.counts[COUNT_KEY[c]]}</span>}
                  </div>
                  {data === 'loading'
                    ? [0, 1].map((i) => (
                        <div key={i} aria-hidden className="flex flex-col gap-s8 rounded-md bg-paper p-s12">
                          <Skeleton className="w-3/4" />
                          <Skeleton className="w-1/2" />
                          <Skeleton className="h-6 w-24 rounded-pill" />
                        </div>
                      ))
                    : cols[c].map((j) => {
                        const l = lines(j);
                        const overdue = j.lateMinutes === null && checkedAt > Date.parse(j.dueAt);
                        const late = (j.lateMinutes ?? 0) > 0;
                        return (
                          <button key={j.id} type="button" onClick={() => open(j)} className="flex min-h-11 flex-col items-start gap-s8 rounded-md border border-line bg-paper p-s12 text-start [overflow-wrap:anywhere] hover:border-brand-2">
                            <span className="text-xl font-bold tabular-nums text-ink">{l.title}</span>
                            <span className="text-base tabular-nums text-ink-2">{l.order}</span>
                            <Badge
                              type={overdue || late ? 'danger' : PILL[c]}
                              className="h-auto max-w-full whitespace-normal py-s4 text-lg font-bold tabular-nums"
                            >
                              {t('card.due', { time: when(j.dueAt, { bareToday: true }) })}
                            </Badge>
                            {(overdue || late) && (
                              <span className="text-lg font-bold text-danger">
                                {overdue ? t('card.overdue') : t('finished.late', { count: j.lateMinutes ?? 0 })}
                              </span>
                            )}
                          </button>
                        );
                      })}
                </section>
              ))}
            </div>
          )}
        </div>
      </div>
      <JobSheet job={current} busy={busy} onClose={() => pick(null)} onAct={(j, a) => void act(j, a)} onPrint={(j) => print([j])} />
      {printing &&
        createPortal(
          <div className="hidden print:absolute print:inset-x-0 print:top-0 print:block print:visible print:[&_*]:visible">
            {printing.map((j) => <PrepCard key={j.id} job={j} />)}
          </div>,
          document.body,
        )}
    </>
  );
}
