'use client';

import { Info, Play } from '@phosphor-icons/react';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState } from 'react';
import { PageHeader } from '@/components/shell/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { InputField } from '@/components/ui/form-field';
import { Notice } from '@/components/ui/notice';
import { Skeleton } from '@/components/ui/skeleton';
import { StateCard } from '@/components/ui/state-card';
import { toast } from '@/components/ui/toast';
import { ApiError, failedState, panelFetch } from '@/lib/panel-fetch';
import { cn } from '@/lib/utils';
import { STORY_STATUSES, type Story, type StoryPage, type StoryStatus } from './types';

const PRESETS = ['blurry', 'unrelated', 'inappropriate'] as const;
const STORY_ALREADY_REVIEWED = 'STORY_ALREADY_REVIEWED';

/**
 * «مراجعة القصص» (352-34228, states 352-40294 / 40470 / 40629) on GET /v1/admin/stories and its approve / reject calls
 * (docs/frontend/stories.md). Not in the API yet, so not drawn: the tab counts, the weekly stats row, the «reported»
 * tab, the points on «نشر», and the export and settings actions (not-built-yet.md).
 */
export function StoriesReview() {
  const t = useTranslations('stories');
  const [status, setStatus] = useState<StoryStatus>('pending');
  const [data, setData] = useState<{ items: Story[]; next: string | null } | 'loading' | 'error' | 'denied'>('loading');
  const [more, setMore] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<Story | null>(null);
  const latest = useRef(0);

  const load = useCallback(async () => {
    const req = ++latest.current;
    setData('loading');
    try {
      const p = await panelFetch<StoryPage>('admin', `/api/admin/stories?status=${status}`);
      if (req === latest.current) setData({ items: p.items, next: p.nextCursor });
    } catch (e) {
      if (req === latest.current) setData(failedState(e) === 'denied' ? 'denied' : 'error');
    }
  }, [status]);
  useEffect(() => void load(), [load]);

  async function loadMore() {
    if (typeof data !== 'object' || !data.next) return;
    setMore(true);
    try {
      const p = await panelFetch<StoryPage>('admin', `/api/admin/stories?status=${status}&cursor=${encodeURIComponent(data.next)}`);
      setData((d) => (typeof d === 'object' ? { items: [...d.items, ...p.items], next: p.nextCursor } : d));
    } catch {
      toast('error', t('failed'));
    } finally {
      setMore(false);
    }
  }

  /** Approve or reject; the decided story leaves the pending list. Someone else's decision reloads the queue. */
  async function decide(s: Story, action: 'approve' | 'reject', reason?: string) {
    setBusy(s.id);
    try {
      await panelFetch<Story>('admin', `/api/admin/stories/${s.id}/${action}`, { method: 'POST', stayOn: [STORY_ALREADY_REVIEWED], ...(reason !== undefined && { body: JSON.stringify({ reason }) }) });
      setData((d) => (typeof d === 'object' ? { ...d, items: d.items.filter((x) => x.id !== s.id) } : d));
      setRejecting(null);
      toast('success', t(action === 'approve' ? 'approved' : 'rejected', { name: s.authorName }));
    } catch (e) {
      if (e instanceof ApiError && e.code === STORY_ALREADY_REVIEWED) {
        setRejecting(null);
        toast('error', t('alreadyReviewed'));
        void load();
      } else toast('error', t('failed'));
    } finally {
      setBusy(null);
    }
  }

  const tab = (s: StoryStatus) => (
    <button
      key={s}
      type="button"
      role="tab"
      aria-selected={s === status}
      onClick={() => setStatus(s)}
      className={cn('flex h-10 items-center rounded-pill border px-s16 text-label-m', s === status ? 'border-brand bg-brand font-bold text-paper' : 'border-line bg-paper text-ink')}
    >
      {t(`tabs.${s}`)}
    </button>
  );

  return (
    <>
      <PageHeader breadcrumb={t('breadcrumb', { tab: t(`tabs.${status}`) })} title={t('title')} />
      <div role="tablist" aria-label={t('tabsLabel')} className="flex flex-wrap gap-s8">
        {STORY_STATUSES.map(tab)}
      </div>

      {data === 'denied' ? (
        <StateCard kind="denied" title={t('denied.title')} body={t('denied.body')} />
      ) : data === 'error' ? (
        <StateCard kind="error" title={t('error.title')} body={t('error.body')} action={<Button onClick={() => void load()}>{t('error.action')}</Button>} />
      ) : data !== 'loading' && data.items.length === 0 ? (
        <StateCard
          kind="orders"
          title={t(`empty.${status}.title`)}
          body={t(`empty.${status}.body`)}
          action={status === 'pending' && <Button variant="secondary" onClick={() => setStatus('approved')}>{t('empty.pending.action')}</Button>}
        />
      ) : (
        <>
          <ul className="grid grid-cols-1 gap-s16 sm:grid-cols-2 xl:grid-cols-4" aria-busy={data === 'loading'}>
            {data === 'loading'
              ? Array.from({ length: 4 }, (_, i) => (
                  <li key={i} className="flex flex-col gap-[10px] rounded-md border border-line bg-paper p-s12">
                    <Skeleton className="h-[190px] w-full" />
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-9 w-full" />
                  </li>
                ))
              : data.items.map((s) => <StoryCard key={s.id} s={s} busy={busy === s.id} disabled={busy !== null} onApprove={() => void decide(s, 'approve')} onReject={() => setRejecting(s)} />)}
          </ul>
          {data !== 'loading' && data.next && (
            <Button variant="secondary" className="self-center" loading={more} onClick={() => void loadMore()}>{t('more')}</Button>
          )}
          {status === 'pending' && <Notice tone="info" icon={Info} text={t('notice')} />}
        </>
      )}

      {rejecting && <RejectDialog story={rejecting} busy={busy === rejecting.id} onClose={() => setRejecting(null)} onReject={(reason) => void decide(rejecting, 'reject', reason)} />}
    </>
  );
}

function StoryCard({ s, busy, disabled, onApprove, onReject }: { s: Story; busy: boolean; disabled: boolean; onApprove: () => void; onReject: () => void }) {
  const t = useTranslations('stories');
  const locale = useLocale();
  const store = s.vendor ? (locale === 'en' ? s.vendor.name.en : s.vendor.name.ar) : null;
  return (
    <li className="flex flex-col gap-[10px] rounded-md border border-line bg-paper p-s12">
      <div className="relative h-[190px] overflow-hidden rounded-[12px] bg-sand">
        {s.mediaUrl &&
          (s.mediaKind === 'video' ? (
            <video src={s.mediaUrl} controls preload="metadata" aria-label={t('media', { name: s.authorName })} className="size-full object-cover" />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element -- the API's public CDN URL, shown as is
            <img src={s.mediaUrl} alt={t('media', { name: s.authorName })} className="size-full object-cover" />
          ))}
        {s.mediaKind === 'video' && <Play size={20} weight="fill" aria-hidden className="pointer-events-none absolute start-s8 top-s8 text-paper" />}
      </div>
      <div className="flex flex-col gap-[2px]">
        <p className="text-label-m font-bold text-ink">{s.authorName}</p>
        <p className="text-caption text-ink-2">{[s.orderNumber && t('order', { number: s.orderNumber }), store].filter(Boolean).join(' · ')}</p>
        {s.caption && <p className="text-body-m text-ink">{s.caption}</p>}
        {s.status === 'rejected' && s.rejectionReason && <p className="text-caption text-danger">{t('reasonShown', { reason: s.rejectionReason })}</p>}
      </div>
      {s.status === 'pending' ? (
        <div className="mt-auto flex gap-s8">
          <Button size="S" className="flex-1 rounded-[12px]" loading={busy} disabled={disabled} onClick={onApprove}>{t('approve')}</Button>
          <Button size="S" variant="ghost" className="rounded-[12px]" disabled={disabled} onClick={onReject}>{t('reject')}</Button>
        </div>
      ) : (
        <div className="mt-auto">
          <Badge type={s.status === 'approved' ? 'success' : 'danger'}>{t(`tabs.${s.status}`)}</Badge>
        </div>
      )}
    </li>
  );
}

function RejectDialog({ story, busy, onClose, onReject }: { story: Story; busy: boolean; onClose: () => void; onReject: (reason: string) => void }) {
  const t = useTranslations('stories.rejectDialog');
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string>();
  return (
    <ConfirmDialog
      open
      wide
      destructive
      onOpenChange={(o) => !o && !busy && onClose()}
      title={t('title', { name: story.authorName })}
      body={t('body')}
      confirmLabel={t('confirm')}
      loading={busy}
      onConfirm={() => {
        const r = reason.trim();
        if (!r || r.length > 500) return setError(t(r ? 'tooLong' : 'required'));
        onReject(r);
      }}
    >
      <div role="group" aria-label={t('presetsLabel')} className="flex flex-wrap gap-s8">
        {PRESETS.map((p) => (
          <Chip
            key={p}
            selected={reason === t(`presetText.${p}`)}
            onClick={() => {
              setReason(t(`presetText.${p}`));
              setError(undefined);
            }}
          >
            {t(`presets.${p}`)}
          </Chip>
        ))}
      </div>
      <InputField
        label={t('label')}
        hint={t('hint')}
        error={error}
        maxLength={500}
        value={reason}
        onChange={(e) => {
          setReason(e.target.value);
          setError(undefined);
        }}
        autoFocus
      />
    </ConfirmDialog>
  );
}
