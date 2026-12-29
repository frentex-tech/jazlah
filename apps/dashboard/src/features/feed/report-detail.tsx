'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useState } from 'react';
import { BackButton } from '@/components/shell/back-button';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { FormField, fieldClass } from '@/components/ui/form-field';
import { RowLink } from '@/components/ui/row-link';
import { Skeleton } from '@/components/ui/skeleton';
import { StateCard } from '@/components/ui/state-card';
import { toast } from '@/components/ui/toast';
import { Link } from '@/i18n/navigation';
import { at as atOf, since } from '@/lib/date';
import { ApiError, failedState, panelFetch, PERMISSION_DENIED } from '@/lib/panel-fetch';
import { cn } from '@/lib/utils';
import { BanDialog } from './ban-dialog';
import { FEED_PAGES, FeedTabs, type FeedPage } from './feed-tabs';
import { Kv } from './kv';
import { RemoveDialog } from './remove-dialog';
import { Transcript } from './transcript';
import { FEED_CHANGED, NOTE_MAX, type RemoveBody, type Report, type ReportAction, type ReportActionBody, nameOr, reportBadge } from './types';

const box = 'flex w-full flex-col gap-s16 rounded-md border border-line bg-paper p-s24 max-md:p-s16';
/** The API's «not now» answers: its message is shown and the report re-read (§3.2 concurrency). */
const STALE = ['REPORT_ACTION_NOT_ALLOWED', 'LISTING_ACTION_NOT_ALLOWED', 'FEED_BAN_UNCHANGED'];
type Noted = 'warn' | 'dismiss' | 'close';
const LIST_OF: Record<Report['targetType'], FeedPage> = { conversation: 'reports', listing: 'listings', buy_request: 'requests' };

/** «تفاصيل البلاغ» (131-48056) on moderation.md §5.4: the transcript (conversations only), the summary, the decisions `allowedActions` offers, the history. */
export function ReportDetail({ id }: { id: string }) {
  const t = useTranslations('feed.report');
  const tt = useTranslations('feed.tabs');
  const tf = useTranslations('feed');
  const ts = useTranslations('state');
  const locale = useLocale();
  const [r, setR] = useState<Report | 'loading' | 'error' | 'denied' | 'soon' | 'missing'>('loading');
  const [busy, setBusy] = useState<ReportAction | null>(null);
  const [dialog, setDialog] = useState<Noted | 'remove_content' | 'ban' | null>(null);
  const [note, setNote] = useState('');

  /** `quiet` re-reads without the skeleton, so the transcript stays mounted (and isn't read, and audited, again). */
  const load = useCallback(async (quiet = false) => {
    if (!quiet) setR('loading');
    try {
      setR(await panelFetch<Report>('admin', `/api/admin/feed/reports/${id}`));
    } catch (e) {
      const code = e instanceof ApiError ? e.code : '';
      // FEATURE_DISABLED (the feed flag went off) reads as not found, like the page does with the flag off.
      setR(code === 'NOT_FOUND' || code === 'FEATURE_DISABLED' ? 'missing' : failedState(e));
    }
  }, [id]);
  useEffect(() => void load(), [load]);

  const at = (iso: string) => atOf(iso, locale);

  async function act(body: ReportActionBody) {
    if (busy) return;
    setBusy(body.action);
    try {
      // The answer is the next GET's body: shown as it comes.
      setR(await panelFetch<Report>('admin', `/api/admin/feed/reports/${id}/actions`, { method: 'POST', body: JSON.stringify(body) }));
      setDialog(null);
      setNote('');
      toast('success', t(`done.${body.action}`));
      window.dispatchEvent(new Event(FEED_CHANGED));
    } catch (e) {
      const code = e instanceof ApiError ? e.code : '';
      if (STALE.includes(code)) {
        toast('error', (e as ApiError).serverMessage || t('failed'));
        setDialog(null);
        void load(true);
        window.dispatchEvent(new Event(FEED_CHANGED));
      } else if (code === PERMISSION_DENIED) {
        setDialog(null);
        setR('denied');
      } else toast('error', (e instanceof ApiError && e.serverMessage) || t('failed'));
    } finally {
      setBusy(null);
    }
  }

  const title = typeof r === 'object' ? t('title', { number: `\u2066#${r.number}\u2069` } /* LTR isolate inside RTL */) : t('breadcrumb');
  // P4U-9: the list this report is on (a post's reports are on its list's «مُبلّغ عنها», the default tab); conversation
  // reports, and a report not loaded yet, are under «البلاغات».
  const list: FeedPage = typeof r === 'object' ? LIST_OF[r.targetType] : 'reports';
  return (
    <>
      <div className="flex w-full min-w-0 flex-col gap-s4">
        <nav aria-label={t('breadcrumb')} className="flex flex-wrap gap-s4 text-body-m text-ink-2">
          <span>{t('home')}</span>
          <span aria-hidden>/</span>
          <Link href={FEED_PAGES[list]} className="hover:text-ember">{tt(list)}</Link>
          {typeof r === 'object' && <><span aria-hidden>/</span><span>{title}</span></>}
        </nav>
        <h1 className="text-h1 text-ink">{title}</h1>
      </div>
      <FeedTabs current={list} />
      {r === 'loading' ? (
        <div className="flex w-full flex-col gap-s24 lg:flex-row">
          <Skeleton className="h-[480px] w-full lg:w-[748px]" />
          <Skeleton className="h-[360px] w-full lg:w-[360px]" />
        </div>
      ) : r === 'denied' ? (
        <StateCard kind="denied" title={t('denied.title')} body={t('denied.body')} action={<BackButton label={t('denied.action')} panel="admin" />} />
      ) : r === 'soon' ? (
        <StateCard kind="soon" title={ts('soon.title')} body={ts('soon.body')} />
      ) : r === 'missing' ? (
        <StateCard kind="search" title={ts('notFound.title')} body={ts('notFound.body')} action={<BackButton label={ts('denied.action')} panel="admin" />} />
      ) : r === 'error' ? (
        <StateCard kind="error" title={t('error.title')} body={t('error.body')} action={<Button onClick={() => void load()}>{tf('retry')}</Button>} />
      ) : (
        body(r)
      )}
    </>
  );

  // A render helper, not a component: a component declared here would remount (and refetch the transcript) on each render.
  function body(r: Report) {
    const can = (a: ReportAction) => r.allowedActions.includes(a);
    const request = r.context.type === 'feed_buy_request';
    const postHref = `${request ? '/admin/feed/buy-requests' : '/admin/feed/listings'}/${r.context.id}`;
    // `context.status` null: the post is gone (deleted), so no link.
    const deleted = r.context.status === null;
    const gone = deleted || r.context.status === 'removed';
    const badge = reportBadge(r.status);
    const post = (
      <>
        {deleted ? r.context.title : <RowLink href={postHref} className="text-ember underline-offset-2 hover:underline">{r.context.title}</RowLink>}
        {gone && <Badge type="danger">{t(request ? 'summary.removedRequest' : 'summary.removedListing')}</Badge>}
      </>
    );
    const decision = (a: ReportAction, label: string, variant: 'secondary' | 'danger' | 'ghost', onClick: () => void) =>
      can(a) && (
        <Button key={a} variant={variant} className="w-full" loading={busy === a} disabled={!!busy} onClick={onClick}>
          {label}
        </Button>
      );
    const noted = (a: Noted) => () => { setNote(''); setDialog(a); };
    const reported = { ...r.reportedUser, name: nameOr(tf, r.reportedUser.name) };
    return (
      // The aside (details, decision) is first in the DOM, so phones and the tab order reach it first (D4-5); lg draws it at the end of the 748/360 row.
      <div className="flex w-full flex-col items-start gap-s24 lg:flex-row-reverse">
        <aside className="flex w-full flex-col gap-s24 lg:w-[360px] lg:shrink-0">
          <section aria-labelledby="report-summary" className={box}>
            <div className="flex items-center justify-between gap-s8">
              <h2 id="report-summary" className="text-h2 text-ink">{t('summary.title')}</h2>
              <Badge type={badge.type}>{tf(`reportStatus.${badge.key}`)}</Badge>
            </div>
            <dl className="flex flex-col gap-s12">
              <Kv k={t('summary.reason')} v={tf(`reasons.${r.reason}`)} />
              <Kv k={t('summary.reporter')} v={nameOr(tf, r.reporter.name)} />
              <Kv k={t('summary.reported')} v={<>{reported.name}{reported.feedBanned && <Badge type="danger">{tf('badge.banned')}</Badge>}</>} />
              <Kv k={t(`summary.${r.context.type}`)} v={post} />
              <Kv k={t('summary.createdAt')} v={at(r.createdAt)} />
              <Kv k={t('summary.previous')} v={r.previousReports} />
              {r.note && <Kv k={t('summary.note')} v={r.note} />}
            </dl>
          </section>
          <section aria-labelledby="report-decision" className={box}>
            <h2 id="report-decision" className="text-h2 text-ink">{t('decision.title')}</h2>
            {r.closedAt ? (
              <p className="text-body-m text-ink-2">{t('decision.closedAt', { date: at(r.closedAt) })}</p>
            ) : r.allowedActions.length === 0 ? (
              <p className="text-body-m text-ink-2">{t('decision.none')}</p>
            ) : (
              <div className="flex flex-col gap-s12">
                {decision('remove_content', t(request ? 'decision.removeRequest' : 'decision.removeListing'), 'secondary', () => setDialog('remove_content'))}
                {decision('warn', t('decision.warn'), 'secondary', noted('warn'))}
                {decision('ban', t('decision.ban'), 'danger', () => setDialog('ban'))}
                {decision('dismiss', t('decision.dismiss'), 'ghost', noted('dismiss'))}
                {decision('close', t('decision.close'), 'ghost', noted('close'))}
              </div>
            )}
          </section>
        </aside>
        <div className="flex w-full min-w-0 flex-col gap-s24 lg:max-w-[748px] lg:flex-1">
          {r.targetType === 'conversation' ? (
            <Transcript reportId={r.id} />
          ) : (
            <section aria-labelledby="report-target" className={box}>
              <h2 id="report-target" className="text-h2 text-ink">{t('target.title')}</h2>
              <dl className="flex flex-col gap-s12">
                <Kv k={t(`target.${r.context.type}`)} v={post} />
              </dl>
              {!deleted && (
                <RowLink href={postHref} className="self-start text-label-m text-ember">{t(request ? 'target.openRequest' : 'target.openListing')}</RowLink>
              )}
            </section>
          )}
          {r.actions.length > 0 && (
            <section aria-labelledby="report-history" className={box}>
              <h2 id="report-history" className="text-h2 text-ink">{t('history.title')}</h2>
              <ol className="flex flex-col gap-s12">
                {r.actions.map((a, i) => (
                  <li key={`${a.action}-${a.at}-${i}`} className="flex flex-col gap-[2px]">
                    <span className="text-label-m text-ink">{t(`history.actions.${a.action}`)} · {a.by ? nameOr(tf, a.by.name) : t('history.system')}</span>
                    <time dateTime={a.at} title={at(a.at)} className="text-caption text-ink-2">{since(a.at, locale)} · {at(a.at)}</time>
                    {a.note && <span className="text-body-m text-ink-2">{a.note}</span>}
                  </li>
                ))}
              </ol>
            </section>
          )}
        </div>
        <RemoveDialog
          open={dialog === 'remove_content'}
          kind={request ? 'request' : 'listing'}
          title={r.context.title}
          // A conversation's reported user may not own the post, so no name then.
          owner={r.targetType === 'conversation' ? undefined : r.reportedUser.name ?? undefined}
          busy={busy === 'remove_content'}
          onConfirm={(b: RemoveBody) => void act({ action: 'remove_content', reasonCode: b.reasonCode, note: b.note })}
          onClose={() => setDialog(null)}
        />
        <BanDialog open={dialog === 'ban'} name={reported.name} busy={busy === 'ban'} onConfirm={(reason: string) => void act({ action: 'ban', note: reason })} onClose={() => setDialog(null)} />
        <ConfirmDialog
          wide
          open={dialog === 'warn' || dialog === 'dismiss' || dialog === 'close'}
          onOpenChange={(v) => !busy && !v && setDialog(null)}
          title={dialog === 'warn' ? t('confirm.warnTitle', { name: reported.name }) : t(dialog === 'close' ? 'confirm.closeTitle' : 'confirm.dismissTitle', { number: r.number })}
          body={t(dialog === 'warn' ? 'confirm.warnBody' : dialog === 'close' ? 'confirm.closeBody' : 'confirm.dismissBody')}
          confirmLabel={t(dialog === 'warn' ? 'decision.warn' : dialog === 'close' ? 'decision.close' : 'decision.dismiss')}
          cancelLabel={t('confirm.cancel')}
          loading={!!busy}
          onConfirm={() => dialog && dialog !== 'remove_content' && dialog !== 'ban' && void act({ action: dialog, note: note.trim() || null })}
        >
          <FormField label={t('confirm.note')}>
            {({ id: fid, describedBy, invalid }) => (
              <textarea id={fid} rows={3} maxLength={NOTE_MAX} aria-describedby={describedBy} aria-invalid={invalid || undefined} value={note}
                onChange={(e) => setNote(e.target.value)} className={cn(fieldClass(invalid), 'h-auto py-s12')} />
            )}
          </FormField>
        </ConfirmDialog>
      </div>
    );
  }
}
