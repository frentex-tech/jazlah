'use client';

import { Eye, Info, Play } from '@phosphor-icons/react';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState } from 'react';
import { PageHeader } from '@/components/shell/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { FileUpload, type UploadTicket } from '@/components/ui/file-upload';
import { FormField, InputField } from '@/components/ui/form-field';
import { Notice } from '@/components/ui/notice';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { StateCard } from '@/components/ui/state-card';
import { toast } from '@/components/ui/toast';
import { fieldErrors, loadAll } from '@/features/catalog/client';
import { useFeatures } from '@/features/flags/context';
import { csvTime, downloadCsv } from '@/lib/csv';
import { dayOf, timeOf } from '@/lib/date';
import { ApiError, failedState, panelFetch } from '@/lib/panel-fetch';
import { cn } from '@/lib/utils';
import { useCan } from '@/features/staff/me-context';
import {
  AUTHOR_TYPES, CAPTION_MAX, HOURS, isLive, LINK_KINDS, MODERATIONS, STORY_MEDIA, STORY_STATUSES,
  type AuthorType, type OfferStory, type Story, type StoryCounts, type StoryPage, type StorySettings, type StoryStatus,
} from './types';

const PRESETS = ['blurry', 'unrelated', 'inappropriate'] as const;
const STORY_ALREADY_REVIEWED = 'STORY_ALREADY_REVIEWED';
const STORY_NOT_PUBLISHED = 'STORY_NOT_PUBLISHED';
type Named = { id: string; name: { ar: string; en: string } };

/**
 * «مراجعة القصص» (352-34228, states 352-40294 / 40470 / 40629) on `/v1/admin/stories*` (STY-API-1). The tabs carry the
 * counts and the KPI row (both from GET counts); «مخفية» replaces the frame's «مُبلَّغ عنها» (reports are not built,
 * not-built-yet.md). Points on «نشر» come with loyalty. While
 * `features.vendorStories` is on, Jazlah's own story («قصة جديدة») and the author filter show.
 */
export function StoriesReview() {
  const t = useTranslations('stories');
  const locale = useLocale();
  const offers = useFeatures().vendorStories;
  const [status, setStatus] = useState<StoryStatus>('pending');
  const [author, setAuthor] = useState<AuthorType | ''>('');
  const [data, setData] = useState<{ items: Story[]; next: string | null } | 'loading' | 'error' | 'denied'>('loading');
  const [counts, setCounts] = useState<StoryCounts | null>(null);
  const [settings, setSettings] = useState<StorySettings | null>(null);
  const [more, setMore] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [reasonFor, setReasonFor] = useState<{ story: Story; action: 'reject' | 'hide' } | null>(null);
  const [dialog, setDialog] = useState<'settings' | 'new' | null>(null);
  const latest = useRef(0);
  const query = `status=${status}${offers && author ? `&authorType=${author}` : ''}`;

  const load = useCallback(async () => {
    const req = ++latest.current;
    setData('loading');
    try {
      const p = await panelFetch<StoryPage>('admin', `/api/admin/stories?${query}`);
      if (req === latest.current) setData({ items: p.items, next: p.nextCursor });
    } catch (e) {
      if (req === latest.current) setData(failedState(e) === 'denied' ? 'denied' : 'error');
    }
  }, [query]);
  useEffect(() => void load(), [load]);
  const loadCounts = useCallback(() => panelFetch<StoryCounts>('admin', '/api/admin/stories/counts').then(setCounts, () => {}), []);
  useEffect(() => {
    void loadCounts();
    panelFetch<StorySettings>('admin', '/api/admin/stories/settings').then(setSettings, () => {});
  }, [loadCounts]);

  async function loadMore() {
    if (typeof data !== 'object' || !data.next) return;
    setMore(true);
    try {
      const p = await panelFetch<StoryPage>('admin', `/api/admin/stories?${query}&cursor=${encodeURIComponent(data.next)}`);
      setData((d) => (typeof d === 'object' ? { items: [...d.items, ...p.items], next: p.nextCursor } : d));
    } catch {
      toast('error', t('failed'));
    } finally {
      setMore(false);
    }
  }

  /** Approve, reject or hide; the story leaves this tab. Someone else's decision first reloads the tab. */
  async function decide(s: Story, action: 'approve' | 'reject' | 'hide', reason?: string) {
    setBusy(s.id);
    try {
      await panelFetch<Story>('admin', `/api/admin/stories/${s.id}/${action}`, { method: 'POST', stayOn: [STORY_ALREADY_REVIEWED, STORY_NOT_PUBLISHED], ...(reason !== undefined && { body: JSON.stringify({ reason }) }) });
      setData((d) => (typeof d === 'object' ? { ...d, items: d.items.filter((x) => x.id !== s.id) } : d));
      setReasonFor(null);
      toast('success', t({ approve: 'approved', reject: 'rejected', hide: 'hidden' }[action], { name: s.authorName }));
      void loadCounts();
    } catch (e) {
      if (e instanceof ApiError && (e.code === STORY_ALREADY_REVIEWED || e.code === STORY_NOT_PUBLISHED)) {
        setReasonFor(null);
        toast('error', t(e.code === STORY_ALREADY_REVIEWED ? 'alreadyReviewed' : 'notPublished'));
        void load();
        void loadCounts();
      } else toast('error', t('failed'));
    } finally {
      setBusy(null);
    }
  }

  async function exportTab() {
    try {
      const items = await loadAll<Story>('admin', `/api/admin/stories?${query}`);
      const rows = [[t('csv.author'), t('csv.type'), t('csv.order'), t('csv.store'), t('csv.caption'), t('csv.status'), t('csv.posted'), t('csv.views'), t('csv.reason')],
        ...items.map((s) => [s.authorName, t(`authors.${s.authorType}`), s.orderNumber, (locale === 'en' ? s.vendor?.name.en : s.vendor?.name.ar) ?? null, s.caption, t(s.status === 'approved' && s.isExpired ? 'tabs.expired' : `tabs.${s.status}`), csvTime(s.createdAt), s.viewCount, s.rejectionReason])];
      downloadCsv(`jazla-stories-${status}.csv`, rows);
    } catch {
      toast('error', t('failed'));
    }
  }

  const tab = (s: StoryStatus) => {
    const active = s === status;
    return (
      <button
        key={s}
        type="button"
        role="tab"
        aria-selected={active}
        onClick={() => setStatus(s)}
        className={cn('flex h-10 items-center gap-s8 rounded-pill border px-s16 text-label-m', active ? 'border-brand bg-brand font-bold text-paper' : 'border-line bg-paper text-ink-2')}
      >
        {t(`tabs.${s}`)}
        {counts && <span className={cn('rounded-pill px-[7px] py-px text-caption', active ? 'bg-gold-light text-brand' : 'bg-sand text-ink-2')}>{counts[s]}</span>}
      </button>
    );
  };

  return (
    <>
      <PageHeader
        breadcrumb={t('breadcrumb', { tab: t(`tabs.${status}`) })}
        title={t('title')}
        actions={
          <>
            <Button variant="secondary" disabled={typeof data !== 'object'} onClick={() => void exportTab()}>{t('export')}</Button>
            {offers && <Button variant="secondary" onClick={() => setDialog('new')}>{t('new.open')}</Button>}
            <Button disabled={!settings} onClick={() => setDialog('settings')}>{t('settings.open')}</Button>
          </>
        }
      />
      <div className="flex flex-wrap items-center justify-between gap-s12">
        <div role="tablist" aria-label={t('tabsLabel')} className="flex flex-wrap gap-s8">
          {STORY_STATUSES.map(tab)}
        </div>
        {offers && (
          <Select aria-label={t('author')} value={author} onChange={(e) => setAuthor(e.target.value as AuthorType | '')} className="w-[200px]">
            <option value="">{t('authorAll')}</option>
            {AUTHOR_TYPES.map((a) => <option key={a} value={a}>{t(`authors.${a}`)}</option>)}
          </Select>
        )}
      </div>
      <div className="grid grid-cols-2 gap-s16 xl:grid-cols-4">
        <Kpi label={t('kpi.pending')} value={counts && String(counts.pending)} />
        <Kpi label={t('kpi.thisWeek')} value={counts && String(counts.publishedThisWeek)} />
        <Kpi label={t('kpi.points')} value={counts && new Intl.NumberFormat('en-US').format(counts.pointsAwarded)} />
        <Kpi label={t('kpi.reviewTime')} value={counts && (counts.avgReviewMinutes === null ? '—' : t('minutes', { count: Math.round(counts.avgReviewMinutes) }))} />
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
              : data.items.map((s) => (
                  <StoryCard
                    key={s.id}
                    s={s}
                    busy={busy === s.id}
                    disabled={busy !== null}
                    onApprove={() => void decide(s, 'approve')}
                    onReject={() => setReasonFor({ story: s, action: 'reject' })}
                    onHide={() => setReasonFor({ story: s, action: 'hide' })}
                  />
                ))}
          </ul>
          {data !== 'loading' && data.next && (
            <Button variant="secondary" className="self-center" loading={more} onClick={() => void loadMore()}>{t('more')}</Button>
          )}
          {status === 'pending' && <Notice tone="info" icon={Info} text={t(settings?.moderation === 'post' ? 'noticePost' : 'notice')} />}
        </>
      )}

      {reasonFor && (
        <ReasonDialog
          story={reasonFor.story}
          action={reasonFor.action}
          busy={busy === reasonFor.story.id}
          onClose={() => setReasonFor(null)}
          onConfirm={(reason) => void decide(reasonFor.story, reasonFor.action, reason)}
        />
      )}
      {dialog === 'settings' && settings && <SettingsDialog settings={settings} onClose={() => setDialog(null)} onSaved={(s) => (setSettings(s), setDialog(null))} />}
      {dialog === 'new' && (
        <NewStoryDialog
          onClose={() => setDialog(null)}
          onCreated={() => {
            setDialog(null);
            void loadCounts();
            if (status === 'approved') void load();
            else setStatus('approved');
          }}
        />
      )}
    </>
  );
}

function Kpi({ label, value }: { label: string; value: string | null }) {
  return (
    <section aria-label={label} className="flex flex-col gap-[6px] rounded-md border border-line bg-paper px-s20 py-s16">
      <h2 className="text-caption text-muted">{label}</h2>
      {value ? <p className="text-[28px] font-bold leading-tight text-ink">{value}</p> : <Skeleton className="h-[35px] w-16" />}
    </section>
  );
}

/** One story; without the handlers (the store's own list) it shows its state only. */
export function StoryCard({ s, busy = false, disabled = false, onApprove, onReject, onHide }: { s: Story; busy?: boolean; disabled?: boolean; onApprove?: () => void; onReject?: () => void; onHide?: () => void }) {
  const t = useTranslations('stories');
  const locale = useLocale();
  const store = s.vendor ? (locale === 'en' ? s.vendor.name.en : s.vendor.name.ar) : null;
  const sub = s.authorType === 'customer' ? [s.orderNumber && t('order', { number: s.orderNumber }), store] : [t(`authors.${s.authorType}`), s.link && t(`linksTo.${s.link.kind}`)];
  const live = isLive(s);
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
        <p className="text-caption text-ink-2">{sub.filter(Boolean).join(' · ')}</p>
        {s.caption && <p className="text-body-m text-ink">{s.caption}</p>}
        {s.publishedAt && s.status !== 'rejected' && (
          <p className="flex items-center gap-s4 text-caption text-ink-2">
            <Eye size={14} aria-hidden />
            {t('views', { count: s.viewCount })}
            {s.status === 'approved' && s.expiresAt && ` · ${t(live ? 'expires' : 'expired', { at: `${dayOf(s.expiresAt, locale)} ${timeOf(s.expiresAt, locale)}` })}`}
          </p>
        )}
        {(s.status === 'rejected' || s.status === 'hidden') && s.rejectionReason && <p className="text-caption text-danger">{t(s.status === 'hidden' ? 'hiddenReason' : 'reasonShown', { reason: s.rejectionReason })}</p>}
      </div>
      {s.status === 'pending' && onApprove ? (
        <div className="mt-auto flex gap-s8">
          <Button size="S" className="flex-1 rounded-[12px]" loading={busy} disabled={disabled} onClick={onApprove}>{t('approve')}</Button>
          <Button size="S" variant="ghost" className="rounded-[12px]" disabled={disabled} onClick={onReject}>{t('reject')}</Button>
        </div>
      ) : (
        <div className="mt-auto flex items-center justify-between gap-s8">
          <Badge type={s.status === 'approved' ? (live ? 'success' : 'neutral') : s.status === 'pending' ? 'info' : s.status === 'hidden' ? 'warning' : 'danger'}>{t(s.status === 'approved' && !live ? 'tabs.expired' : `tabs.${s.status}`)}</Badge>
          {s.status === 'approved' && onHide && (
            <Button size="S" variant="ghost" className="rounded-[12px]" loading={busy} disabled={disabled} onClick={onHide} aria-label={t('hideStory', { name: s.authorName })}>{t('hide')}</Button>
          )}
        </div>
      )}
    </li>
  );
}

function ReasonDialog({ story, action, busy, onClose, onConfirm }: { story: Story; action: 'reject' | 'hide'; busy: boolean; onClose: () => void; onConfirm: (reason: string) => void }) {
  const t = useTranslations(action === 'reject' ? 'stories.rejectDialog' : 'stories.hideDialog');
  const tp = useTranslations('stories.rejectDialog');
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
        if (!r || r.length > 500) return setError(tp(r ? 'tooLong' : 'required'));
        onConfirm(r);
      }}
    >
      {action === 'reject' && (
        <div role="group" aria-label={tp('presetsLabel')} className="flex flex-wrap gap-s8">
          {PRESETS.map((p) => (
            <Chip
              key={p}
              selected={reason === tp(`presetText.${p}`)}
              onClick={() => {
                setReason(tp(`presetText.${p}`));
                setError(undefined);
              }}
            >
              {tp(`presets.${p}`)}
            </Chip>
          ))}
        </div>
      )}
      <InputField
        label={t('label')}
        hint={tp('hint')}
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

/** «إعدادات القصص»: review before or after publishing, and the hours a story shows (1 to 168). */
function SettingsDialog({ settings, onClose, onSaved }: { settings: StorySettings; onClose: () => void; onSaved: (s: StorySettings) => void }) {
  const t = useTranslations('stories.settings');
  const [moderation, setModeration] = useState(settings.moderation);
  const [hours, setHours] = useState(String(settings.visibilityHours));
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  async function save() {
    const n = Number(hours);
    if (!/^\d+$/.test(hours.trim()) || n < HOURS.min || n > HOURS.max) return setError(t('hoursRange', HOURS));
    setBusy(true);
    try {
      const s = await panelFetch<StorySettings>('admin', '/api/admin/stories/settings', { method: 'PUT', body: JSON.stringify({ moderation, visibilityHours: n }) });
      toast('success', t('saved'));
      onSaved(s);
    } catch (e) {
      if (fieldErrors(e)?.visibilityHours) setError(t('hoursRange', HOURS));
      else toast('error', t('failed'));
    } finally {
      setBusy(false);
    }
  }
  return (
    <ConfirmDialog open wide onOpenChange={(o) => !o && !busy && onClose()} title={t('title')} body={t('body')} confirmLabel={t('save')} loading={busy} onConfirm={() => void save()}>
      <FormField label={t('moderation')} hint={t(`hints.${moderation}`)}>
        {({ id, describedBy }) => (
          <Select id={id} field aria-describedby={describedBy} value={moderation} onChange={(e) => setModeration(e.target.value as StorySettings['moderation'])}>
            {MODERATIONS.map((m) => <option key={m} value={m}>{t(`modes.${m}`)}</option>)}
          </Select>
        )}
      </FormField>
      <InputField label={t('hours')} hint={t('hoursHint')} inputMode="numeric" dir="ltr" value={hours} error={error} onChange={(e) => (setHours(e.target.value), setError(undefined))} />
    </ConfirmDialog>
  );
}

/**
 * A new story: a photo or a video (30 s at most), a caption and an optional link. The admin's («قصة جديدة من جزلة»)
 * shows at once and links any product or store; a store's links one of its products or itself, and waits for review
 * under pre-moderation (the answer's status says which).
 */
export function NewStoryDialog({ panel = 'admin', onClose, onCreated }: { panel?: 'admin' | 'vendor'; onClose: () => void; onCreated: (s: Story) => void }) {
  const t = useTranslations('stories.new');
  const locale = useLocale();
  const [mediaId, setMediaId] = useState('');
  const [caption, setCaption] = useState('');
  const [kind, setKind] = useState<'' | 'product' | 'store'>('');
  const [target, setTarget] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [options, setOptions] = useState<{ product: Named[]; store: Named[] }>({ product: [], store: [] });
  const stores = useCan('vendors'); // an admin without vendors or catalog gets an empty list, not a refusal (QA U-22)
  const products = useCan('catalog');
  useEffect(() => {
    // shortcut: the link picker lists every published product and active store (fine for this catalog); add a search when it grows.
    if (panel === 'vendor') {
      loadAll<Named>('vendor', '/api/vendor/products?status=published').then((product) => setOptions((o) => ({ ...o, product })), () => {});
      panelFetch<Named>('vendor', '/api/vendor/profile').then((p) => setOptions((o) => ({ ...o, store: [p] })), () => {});
      return;
    }
    if (products) loadAll<Named>('admin', '/api/admin/catalog/products?status=published').then((product) => setOptions((o) => ({ ...o, product })), () => {});
    if (stores) loadAll<Named>('admin', '/api/admin/vendors?status=active').then((store) => setOptions((o) => ({ ...o, store })), () => {});
  }, [panel, stores, products]);

  async function create() {
    const e: Record<string, string> = {};
    if (!mediaId) e.mediaId = t('mediaRequired');
    if (caption.trim().length > CAPTION_MAX) e.caption = t('captionMax', { max: CAPTION_MAX });
    if (kind && !target) e.link = t('targetRequired');
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    const body: OfferStory = { mediaId, caption: caption.trim() || null, link: kind ? { kind, id: target } : null };
    try {
      const s = await panelFetch<Story>(panel, `/api/${panel}/stories`, { method: 'POST', body: JSON.stringify(body) });
      toast('success', t(panel === 'admin' ? 'created' : s.status === 'pending' ? 'sentForReview' : 'published'));
      onCreated(s);
    } catch (err) {
      const f = fieldErrors(err);
      const code = err instanceof ApiError ? err.code : '';
      if (f?.['link.id'] || f?.link) setErrors({ link: t('targetInvalid') });
      else if (code === 'MEDIA_NOT_FOUND' || code === 'MEDIA_NOT_READY' || f?.mediaId) setErrors({ mediaId: t('mediaFailed') });
      else toast('error', t(code === 'FEATURE_DISABLED' ? 'disabled' : 'failed'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <ConfirmDialog open wide onOpenChange={(o) => !o && !busy && onClose()} title={t(panel === 'admin' ? 'title' : 'vendorTitle')} body={t(panel === 'admin' ? 'body' : 'vendorBody')} confirmLabel={t('publish')} loading={busy} onConfirm={() => void create()}>
      <FileUpload
        label={t('media')}
        accept={STORY_MEDIA.join(',')}
        requestTicket={(file) => panelFetch<UploadTicket>(panel, `/api/${panel}/media/uploads`, { method: 'POST', body: JSON.stringify({ purpose: 'stories.media', contentType: file.type, fileName: file.name.slice(0, 255) }) })}
        confirm={(id) => panelFetch(panel, `/api/${panel}/media/${id}/confirm`, { method: 'POST' }).then(() => {})}
        onUploaded={(id) => (setMediaId(id), setErrors(({ mediaId: _, ...rest }) => rest))}
        onRemove={() => setMediaId('')}
      />
      {errors.mediaId && <p role="alert" className="text-caption text-danger">{errors.mediaId}</p>}
      <InputField label={t('caption')} hint={t('captionHint', { max: CAPTION_MAX })} maxLength={CAPTION_MAX} value={caption} error={errors.caption} onChange={(e) => setCaption(e.target.value)} />
      <FormField label={t('link')}>
        {({ id }) => (
          <Select id={id} field value={kind} onChange={(e) => (setKind(e.target.value as typeof kind), setTarget(''))}>
            <option value="">{t('noLink')}</option>
            {LINK_KINDS.map((k) => <option key={k} value={k}>{t(`kinds.${k}`)}</option>)}
          </Select>
        )}
      </FormField>
      {kind && (
        <FormField label={t(`kinds.${kind}`)} error={errors.link}>
          {({ id, invalid }) => (
            <Select id={id} field invalid={invalid} value={target} onChange={(e) => (setTarget(e.target.value), setErrors(({ link: _, ...rest }) => rest))}>
              <option value="">{t('pick')}</option>
              {options[kind].map((o) => <option key={o.id} value={o.id}>{locale === 'en' ? o.name.en : o.name.ar}</option>)}
            </Select>
          )}
        </FormField>
      )}
    </ConfirmDialog>
  );
}
