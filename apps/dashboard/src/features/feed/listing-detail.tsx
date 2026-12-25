'use client';

// The listing detail has no frame (53-FED-DES-1 draws the list and the remove dialog only): built from the occasion
// detail's cards on moderation.md §5.3; ban and unban go through §5.5.
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useState } from 'react';
import { PageHeader } from '@/components/shell/page-header';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { RowLink } from '@/components/ui/row-link';
import { Skeleton } from '@/components/ui/skeleton';
import { StateCard } from '@/components/ui/state-card';
import { toast } from '@/components/ui/toast';
import { nameOf } from '@/features/orders/format';
import { Link } from '@/i18n/navigation';
import { dayOf, timeOf } from '@/lib/date';
import { sar } from '@/lib/money';
import { ApiError, failedState, panelFetch, PERMISSION_DENIED } from '@/lib/panel-fetch';
import { BanDialog } from './ban-dialog';
import { FeedTabs } from './feed-tabs';
import { RemoveDialog } from './remove-dialog';
import {
  FEATURE_DISABLED, type Listing, type ListingStatus, type Loc, type Owner, type Person, type PostAction, type RemovalCode, type RemoveBody, type ReportRef, type RequestStatus, postBadges, reportBadge,
} from './types';

const box = 'flex w-full flex-col gap-s12 rounded-md border border-line bg-paper p-s24 max-md:p-s16';

type PostDetailBase = {
  id: string;
  title: string;
  status: ListingStatus | RequestStatus;
  type: { id: string; name: Loc };
  city: Loc;
  openReports: number;
  publishedAt: string;
  expiresAt: string;
  removedAt: string | null;
  removedReasonCode: RemovalCode | null;
  removedNote: string | null;
  description: string;
  removedBy: Person | null;
  reports: ReportRef[];
  allowedActions: PostAction[];
};

export type PostDetailConfig<D extends PostDetailBase> = {
  section: 'listings' | 'requests';
  kind: 'listing' | 'request';
  api: string;
  ownerOf: (d: D) => Owner;
  /** The kind's own rows (price and quantity, or the requested quantity), each `[label key under detail, value]`. */
  facts: (d: D, locale: string) => [string, string][];
  imagesOf?: (d: D) => string[];
};

function Kv({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-s12">
      <dt className="shrink-0 text-body-m text-ink-2">{k}</dt>
      <dd className="min-w-0 text-end text-body-m text-ink">{v}</dd>
    </div>
  );
}

type Dialog = 'remove' | 'restore' | 'ban' | 'unban' | null;

/** A feed post for the moderator: details, the owner and their ban, the removal, the reports, and `allowedActions` only. */
export function PostDetail<D extends PostDetailBase>({ id, config: c }: { id: string; config: PostDetailConfig<D> }) {
  const t = useTranslations(`feed.${c.section}`);
  const tf = useTranslations('feed');
  const ts = useTranslations('state');
  const locale = useLocale();
  const [d, setD] = useState<D | 'loading' | 'error' | 'denied' | 'soon' | 'missing'>('loading');
  const [dialog, setDialog] = useState<Dialog>(null);
  const [busy, setBusy] = useState(false);

  /** `quiet` re-reads under the shown post (after an action), without the skeleton. */
  const load = useCallback(async (quiet = false) => {
    if (!quiet) setD('loading');
    try {
      setD(await panelFetch<D>('admin', `${c.api}/${id}`));
    } catch (e) {
      const code = e instanceof ApiError ? e.code : '';
      setD(code === 'NOT_FOUND' || code === FEATURE_DISABLED ? 'missing' : failedState(e));
    }
  }, [c.api, id]);
  useEffect(() => void load(), [load]);

  const at = (iso: string) => `${dayOf(iso, locale)} · ${timeOf(iso, locale)}`;

  /** Not allowed now (409): the API's words, then the page re-reads; denied or the flag gone: the page says why. */
  function failed(e: unknown) {
    setDialog(null);
    const code = e instanceof ApiError ? e.code : '';
    if (code === PERMISSION_DENIED) return setD('denied');
    if (code === FEATURE_DISABLED || code === 'NOT_FOUND') return setD('missing');
    toast('error', (e instanceof ApiError && e.serverMessage) || t('detail.failed'));
    if (code === 'LISTING_ACTION_NOT_ALLOWED' || code === 'FEED_BAN_UNCHANGED') void load(true);
  }

  /** Every action; the post's own answer equals its GET, a ban answers the ban state so the post is read again. */
  async function act(url: string, body: unknown, done: string, own: boolean) {
    if (busy) return;
    setBusy(true);
    try {
      const res = await panelFetch<D>('admin', url, { method: 'POST', body: JSON.stringify(body) });
      setDialog(null);
      if (own) setD(res);
      else await load(true);
      toast('success', done);
    } catch (e) {
      failed(e);
    } finally {
      setBusy(false);
    }
  }

  const post = typeof d === 'object' ? d : null;
  const owner = post ? c.ownerOf(post) : null;
  const card = 'h-[360px]';
  return (
    <>
      <PageHeader breadcrumb={t('breadcrumb')} title={post?.title ?? t('detail.title')} />
      <FeedTabs current={c.section} />
      {d === 'loading' ? (
        <Skeleton className="h-[360px] w-full" />
      ) : d === 'denied' ? (
        <StateCard kind="denied" className={card} title={t('denied.title')} body={t('denied.body')} action={<Link href="/admin" className={buttonVariants({ variant: 'secondary' })}>{t('denied.action')}</Link>} />
      ) : d === 'soon' ? (
        <StateCard kind="soon" className={card} title={ts('soon.title')} body={ts('soon.body')} />
      ) : d === 'missing' ? (
        <StateCard kind="search" className={card} title={ts('notFound.title')} body={ts('notFound.body')} />
      ) : d === 'error' ? (
        <StateCard kind="error" className={card} title={t('error.title')} body={t('error.body')} action={<Button onClick={() => void load()}>{tf('retry')}</Button>} />
      ) : (
        body(d)
      )}
      {post && owner && (
        <>
          <RemoveDialog open={dialog === 'remove'} kind={c.kind} title={post.title} owner={owner.name} busy={busy} onClose={() => setDialog(null)}
            onConfirm={(b: RemoveBody) => void act(`${c.api}/${id}/remove`, b, t('detail.removed'), true)} />
          <ConfirmDialog wide open={dialog === 'restore'} onOpenChange={(v) => !v && !busy && setDialog(null)} title={t('detail.restoreTitle', { title: post.title })} body={t('detail.restoreBody')}
            confirmLabel={t('detail.restore')} cancelLabel={t('detail.cancel')} loading={busy} onConfirm={() => void act(`${c.api}/${id}/restore`, {}, t('detail.restored'), true)} />
          <BanDialog open={dialog === 'ban'} name={owner.name} busy={busy} onClose={() => setDialog(null)}
            onConfirm={(reason) => void act(`/api/admin/feed/users/${owner.id}/ban`, { reason }, t('detail.bannedToast', { name: owner.name }), false)} />
          <ConfirmDialog wide open={dialog === 'unban'} onOpenChange={(v) => !v && !busy && setDialog(null)} title={t('detail.unbanTitle', { name: owner.name })} body={t('detail.unbanBody')}
            confirmLabel={t('detail.unban')} cancelLabel={t('detail.cancel')} loading={busy} onConfirm={() => void act(`/api/admin/feed/users/${owner.id}/unban`, {}, t('detail.unbannedToast', { name: owner.name }), false)} />
        </>
      )}
    </>
  );

  function body(p: D) {
    const o = c.ownerOf(p);
    const images = c.imagesOf?.(p) ?? [];
    return (
      <div className="flex w-full flex-col items-start gap-s24 lg:flex-row">
        <div className="flex w-full min-w-0 flex-col gap-s16">
          <section aria-labelledby="post-details" className={box}>
            <div className="flex flex-wrap items-center justify-between gap-s8">
              <h2 id="post-details" className="text-h3 text-ink">{t('detail.details')}</h2>
              <span className="flex flex-wrap gap-s4">
                {postBadges(p, o.feedBanned).map((b) => <Badge key={b.key} type={b.type}>{tf(`badge.${b.key}`)}</Badge>)}
              </span>
            </div>
            <dl className="flex flex-col gap-s12">
              {c.facts(p, locale).map(([k, v]) => <Kv key={k} k={t(`detail.${k}`)} v={v} />)}
              <Kv k={t('detail.type')} v={nameOf(p.type.name, locale)} />
              <Kv k={t('detail.city')} v={nameOf(p.city, locale)} />
              <Kv k={t('detail.published')} v={at(p.publishedAt)} />
              <Kv k={t('detail.expires')} v={at(p.expiresAt)} />
            </dl>
            {p.description && (
              <div className="flex flex-col gap-s8">
                <h3 className="text-label-m text-ink-2">{t('detail.description')}</h3>
                <p className="whitespace-pre-line text-body-m text-ink">{p.description}</p>
              </div>
            )}
          </section>
          {images.length > 0 && (
            <section aria-labelledby="post-images" className={box}>
              <h2 id="post-images" className="text-h3 text-ink">{t('detail.images')}</h2>
              <div className="grid grid-cols-3 gap-s12 max-sm:grid-cols-2">
                {images.map((src) => (
                  // eslint-disable-next-line @next/next/no-img-element -- the API's public CDN URL, shown as is
                  <img key={src} src={src} alt="" className="h-[150px] w-full rounded-md object-cover max-sm:h-24" />
                ))}
              </div>
            </section>
          )}
          {p.status === 'removed' && (
            <section aria-labelledby="post-removal" className={box}>
              <h2 id="post-removal" className="text-h3 text-ink">{t('detail.removal')}</h2>
              <dl className="flex flex-col gap-s12">
                {p.removedReasonCode && <Kv k={t('detail.removalReason')} v={tf(`removal.${p.removedReasonCode}`)} />}
                {p.removedNote && <Kv k={t('detail.removalNote')} v={p.removedNote} />}
                {p.removedBy && <Kv k={t('detail.removedBy')} v={p.removedBy.name} />}
                {p.removedAt && <Kv k={t('detail.removedAt')} v={at(p.removedAt)} />}
              </dl>
            </section>
          )}
          <section aria-labelledby="post-reports" className={box}>
            <h2 id="post-reports" className="text-h3 text-ink">{t('detail.reports')}</h2>
            {p.reports.length === 0 ? (
              <p className="text-body-m text-ink-2">{t('detail.noReports')}</p>
            ) : (
              <ul className="flex flex-col divide-y divide-line">
                {p.reports.map((r) => {
                  const b = reportBadge(r.status);
                  return (
                    <li key={r.id} className="flex flex-wrap items-center justify-between gap-s8 py-s12 first:pt-0 last:pb-0">
                      <div className="flex min-w-0 flex-col gap-[2px]">
                        <RowLink href={`/admin/feed/reports/${r.id}`} className="text-label-m text-ember">{t('detail.report', { number: `\u2066${r.number}\u2069` })}</RowLink>
                        <span className="text-caption text-ink-2">{tf(`reasons.${r.reason}`)} · {at(r.createdAt)}</span>
                      </div>
                      <Badge type={b.type}>{tf(`reportStatus.${b.key}`)}</Badge>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
        <div className="flex w-full flex-col gap-s16 lg:w-[388px] lg:shrink-0">
          <section aria-labelledby="post-owner" className={box}>
            <div className="flex flex-wrap items-center justify-between gap-s8">
              <h2 id="post-owner" className="text-h3 text-ink">{t('detail.owner')}</h2>
              {o.feedBanned && <Badge type="danger">{tf('badge.banned')}</Badge>}
            </div>
            <p className="text-label-m text-ink">{o.name}</p>
            {o.feedBanned ? (
              <Button variant="secondary" disabled={busy} onClick={() => setDialog('unban')}>{t('detail.unban')}</Button>
            ) : (
              <Button variant="secondary" disabled={busy} onClick={() => setDialog('ban')}>{t('detail.ban')}</Button>
            )}
          </section>
          {p.allowedActions.length > 0 && (
            <section aria-labelledby="post-actions" className={box}>
              <h2 id="post-actions" className="text-h3 text-ink">{t('detail.actions')}</h2>
              {p.allowedActions.includes('remove') && <Button variant="danger" disabled={busy} onClick={() => setDialog('remove')}>{t('detail.remove')}</Button>}
              {p.allowedActions.includes('restore') && <Button disabled={busy} onClick={() => setDialog('restore')}>{t('detail.restore')}</Button>}
            </section>
          )}
        </div>
      </div>
    );
  }
}

const LISTING: PostDetailConfig<Listing> = {
  section: 'listings',
  kind: 'listing',
  api: '/api/admin/feed/listings',
  ownerOf: (l) => l.seller,
  facts: (l, locale) => [
    ['price', `${sar(l.priceHalalasPerUnit, locale)} / ${nameOf(l.unit, locale)}`],
    ['quantity', `${l.availableQuantity} ${nameOf(l.unit, locale)}`],
  ],
  imagesOf: (l) => l.images,
};

export function ListingDetail({ id }: { id: string }) {
  return <PostDetail id={id} config={LISTING} />;
}
