'use client';

import { Info } from '@phosphor-icons/react';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState } from 'react';
import { PageHeader } from '@/components/shell/page-header';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { useFormErrors } from '@/components/ui/use-form-errors';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { DateTimeInput } from '@/components/ui/date-picker';
import { fieldClass, FormField, InputField } from '@/components/ui/form-field';
import { Notice } from '@/components/ui/notice';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { StateCard } from '@/components/ui/state-card';
import { toast } from '@/components/ui/toast';
import { fieldErrors } from '@/features/catalog/client';
import { TargetSelect } from '@/features/content/parts';
import { instantOf } from '@/features/coupons/schema';
import { Link, useRouter } from '@/i18n/navigation';
import { dayOf, timeOf } from '@/lib/date';
import { ApiError, failedState, NOT_IMPLEMENTED, panelFetch, PERMISSION_DENIED } from '@/lib/panel-fetch';
import { cn } from '@/lib/utils';
import { STATUS_BADGE, useSegmentText } from './campaigns-list';
import { CampaignSchema, emptyDraft, fromDraft, segmentOf, SegmentSchema, sendBodyOf, toDraft, zodErrors, type Draft, type FieldErrors } from './schema';
import { BODY_MAX, inQuietHours, SEGMENT_KINDS, TIERS, TITLE_MAX, type Campaign } from './types';

const BASE = '/api/admin/campaigns';
const LIST = '/admin/marketing/campaigns';
const card = 'flex w-full flex-col gap-s16 rounded-md border border-line bg-paper p-s20';

/**
 * NOT-DSH-1: «حملة جديدة» (135:62747, filled 135:62854, scheduled 214:30055 and its states), and one campaign. A draft is
 * composed (AR/EN, audience with its live count, an optional deep link, a schedule) then saved or sent; a sent or
 * scheduled campaign shows its counts, and a scheduled one can be cancelled. `at`: a draft's chosen send time from the
 * address, which the API does not keep on a draft (see submit, #1131).
 */
export function CampaignPage({ id, at }: { id?: string; at?: string }) {
  const t = useTranslations('campaigns');
  const ts = useTranslations('state');
  const locale = useLocale();
  const router = useRouter();
  const segmentText = useSegmentText();
  const [state, setState] = useState<Campaign | null | 'loading' | 'error' | 'denied' | 'soon' | 'missing'>(id ? 'loading' : null);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const { formRef, errors, setErrors, reportErrors } = useFormErrors<FieldErrors>({});
  const [busy, setBusy] = useState<'save' | 'send' | 'cancel' | 'delete' | null>(null);
  const [confirm, setConfirm] = useState<'cancel' | 'delete' | 'send' | null>(null);
  const [count, setCount] = useState<number | null>(null);
  // Read on load only: a save that updates the address must not re-read the draft (a skeleton, typing lost).
  const kept = useRef(at);

  const load = useCallback(async () => {
    if (!id) return;
    setState('loading');
    try {
      const c = await panelFetch<Campaign>('admin', `${BASE}/${id}`);
      setState(c);
      setDraft({ ...toDraft(c), ...(c.status === 'draft' && kept.current && { scheduledAt: kept.current }) });
      setErrors({});
    } catch (e) {
      setState(e instanceof ApiError && e.code === 'NOT_FOUND' ? 'missing' : failedState(e));
    }
  }, [id, setErrors]);
  useEffect(() => void load(), [load]);

  // The live audience count, a moment after the segment settles.
  const segment = segmentOf(draft.segment);
  const segmentKey = JSON.stringify(segment);
  useEffect(() => {
    if (!SegmentSchema.safeParse(segment).success) return setCount(null);
    const timer = setTimeout(() => {
      panelFetch<{ count: number }>('admin', `${BASE}/audience-preview`, { method: 'POST', body: JSON.stringify({ segment }) }).then((r) => setCount(r.count), () => setCount(null));
    }, 400);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed on the segment's value, not its identity
  }, [segmentKey]);

  const c = typeof state === 'object' ? state : null;
  const title = c ? (locale === 'en' ? c.titleEn : c.titleAr) : t('newTitle');
  const header = (actions?: React.ReactNode) => <PageHeader breadcrumb={id ? t('breadcrumb') : t('formBreadcrumb')} title={title} actions={actions} />;
  const back = <Link href={LIST} className={buttonVariants({ variant: 'secondary' })}>{t('back')}</Link>;
  if (typeof state === 'string') {
    return (
      <>
        {header()}
        {state === 'error' && <StateCard kind="error" title={ts('error.title')} body={ts('error.body')} action={<Button onClick={() => void load()}>{ts('error.action')}</Button>} />}
        {state === 'denied' && <StateCard kind="denied" title={ts('denied.title')} body={ts('denied.body')} action={back} />}
        {state === 'soon' && <StateCard kind="soon" title={ts('soon.title')} body={ts('soon.body')} action={back} />}
        {state === 'missing' && <StateCard kind="search" title={t('missing.title')} body={t('missing.body')} action={back} />}
        {state === 'loading' && (
          <div role="status" aria-label={t('loading')} className="flex w-full flex-col gap-s24">
            {[320, 240].map((h) => <Skeleton key={h} style={{ height: h }} />)}
          </div>
        )}
      </>
    );
  }

  function failed(e: unknown) {
    const fields = fieldErrors(e);
    const code = e instanceof ApiError ? e.code : 'NETWORK';
    if (fields) {
      reportErrors(fields);
      return toast('error', t('invalid'));
    }
    if (code === PERMISSION_DENIED) return setState('denied');
    // The campaign moved on in another tab or by the sender: say where it is, then show it as it now stands.
    const moved = { CAMPAIGN_CANCELLED: 'isCancelled', CAMPAIGN_ALREADY_SENT: 'alreadySent', CAMPAIGN_NOT_EDITABLE: 'changed', CAMPAIGN_NOT_CANCELLABLE: 'changed' } as const;
    if (code in moved) {
      toast('error', t(moved[code as keyof typeof moved]));
      return void load();
    }
    toast('error', code === NOT_IMPLEMENTED ? ts('soon.toast') : t('failed'));
  }

  /** Saves the draft (new: POST, else PATCH), then sends it when asked. */
  async function submit(send: boolean, confirmed = false) {
    if (send && count === 0) return; // nobody to reach (QA U-9): the button is off and the warning says why
    const body = fromDraft(draft);
    const parsed = CampaignSchema.safeParse(body);
    const scheduled = sendBodyOf(draft);
    const scheduleBad = send && draft.scheduledAt && (!scheduled.scheduledAt || Date.parse(scheduled.scheduledAt) <= Date.now());
    if (!parsed.success || scheduleBad) {
      reportErrors({ ...(parsed.success ? {} : zodErrors(parsed.error)), ...(scheduleBad && { scheduledAt: 'inFuture' }) });
      return toast('error', t('invalid'));
    }
    // Sending now pushes to the whole audience at once: it asks first. A schedule can still be cancelled, so it does not.
    if (send && !scheduled.scheduledAt && !confirmed) return setConfirm('send');
    setBusy(send ? 'send' : 'save');
    try {
      let saved = await panelFetch<Campaign>('admin', c ? `${BASE}/${c.id}` : BASE, { method: c ? 'PATCH' : 'POST', body: JSON.stringify(parsed.data) });
      if (send) saved = await panelFetch<Campaign>('admin', `${BASE}/${saved.id}/send`, { method: 'POST', body: JSON.stringify(scheduled) });
      // `targeted` stays 0 until sending starts (the API takes the audience then): until it does, the estimate shown.
      const reached = saved.stats.targeted || count;
      const done = saved.status === 'scheduled' ? 'scheduled' : 'sent';
      // The API keeps no send time on a draft (only send takes one): the chosen time stays in the form, so the button
      // still schedules instead of sending at once (#1131), and the toast says the draft itself does not hold it.
      const keep = !send && draft.scheduledAt ? draft.scheduledAt : '';
      const url = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(keep) ? keep : ''; // a half-filled time stays in the form only
      toast('success', !send ? t(keep ? 'savedNoTime' : 'saved') : reached ? t(`${done}Toast`, { count: reached }) : t(`${done}ToastPlain`));
      if (c) {
        setState(saved);
        setDraft({ ...toDraft(saved), ...(keep && { scheduledAt: keep }) });
        // The address carries the kept time too, so a reload does not drop it (nor bring back a cleared one).
        if (!send && url !== (kept.current ?? '')) router.replace(`${LIST}/${saved.id}${url ? `?${new URLSearchParams({ at: url })}` : ''}`);
        kept.current = url;
      } else router.replace(`${LIST}/${saved.id}${url ? `?${new URLSearchParams({ at: url })}` : ''}`);
    } catch (e) {
      failed(e);
    } finally {
      setBusy(null);
      if (confirmed) setConfirm(null);
    }
  }

  async function act(kind: 'cancel' | 'delete') {
    setBusy(kind);
    try {
      if (kind === 'delete') {
        await panelFetch('admin', `${BASE}/${c!.id}`, { method: 'DELETE' });
        toast('success', t('deleted'));
        router.replace(LIST);
      } else {
        setState(await panelFetch<Campaign>('admin', `${BASE}/${c!.id}/cancel`, { method: 'POST', body: '{}' }));
        toast('success', t('cancelled'));
      }
      setConfirm(null);
    } catch (e) {
      setConfirm(null);
      failed(e);
    } finally {
      setBusy(null);
    }
  }

  const when = (iso: string) => `${dayOf(iso, locale)} · ${timeOf(iso, locale)}`;

  // A campaign past its draft: what was sent, to whom, and the counts.
  if (c && c.status !== 'draft') {
    return (
      <>
        {header(<>{c.status === 'scheduled' && <Button variant="secondary" onClick={() => setConfirm('cancel')}>{t('cancel')}</Button>}{back}</>)}
        <section aria-label={t('details')} className={card}>
          <div className="flex items-center justify-between">
            <h2 className="text-h3 text-ink">{t('details')}</h2>
            <Badge type={STATUS_BADGE[c.status]}>{t(`statuses.${c.status}`)}</Badge>
          </div>
          <dl className="grid grid-cols-2 gap-s16 max-md:grid-cols-1">
            {[
              [t('form.segment'), segmentText(c.segment)],
              [c.sentAt ? t('sentAt') : t('scheduledAt'), c.sentAt ? when(c.sentAt) : c.scheduledAt ? when(c.scheduledAt) : '—'],
              [t('form.bodyAr'), c.bodyAr],
              [t('form.bodyEn'), c.bodyEn],
            ].map(([k, v]) => (
              <div key={k} className="flex flex-col gap-s4">
                <dt className="text-label-m text-ink-2">{k}</dt>
                <dd className="text-body-m text-ink">{v}</dd>
              </div>
            ))}
          </dl>
        </section>
        <div className="grid grid-cols-4 gap-s16 max-md:grid-cols-2">
          {(['targeted', 'sent', 'failed', 'readCount'] as const).map((k) => (
            <section key={k} aria-label={t(`stats.${k}`)} className={cn(card, 'gap-s8')}>
              <p className="text-label-m text-ink-2">{t(`stats.${k}`)}</p>
              <p className="text-h1 text-ink">{c.stats[k].toLocaleString(locale === 'en' ? 'en' : 'ar-SA-u-nu-latn')}</p>
            </section>
          ))}
        </div>
        {c.stats.skipped.unreachable > 0 && (
          <p className="text-body-m text-ink-2">{t('unreachable', { count: c.stats.skipped.unreachable })}</p>
        )}
        <ConfirmDialog open={confirm === 'cancel'} onOpenChange={(o) => !o && setConfirm(null)} title={t('cancelTitle')} body={t('cancelBody', { title })} confirmLabel={t('cancel')} cancelLabel={t('keep')} destructive loading={busy === 'cancel'} onConfirm={() => void act('cancel')} />
      </>
    );
  }

  const d = draft;
  const err = (k: string) => (errors[k] ? t(`errors.${errorKey(k, errors[k]!)}`) : undefined);
  const edit = (path: string, value: string) => {
    const [k, sub] = path.split('.') as [keyof Draft, string?];
    setDraft((o) => (sub ? { ...o, [k]: { ...(o[k] as object), [sub]: value, ...(path === 'link.kind' && { id: '' }) } } : { ...o, [k]: value }));
    setErrors((e) => Object.fromEntries(Object.entries(e).filter(([f]) => f !== path && !f.startsWith(`${k}.`) && f !== k)));
  };
  const text = (k: 'titleAr' | 'titleEn', label: string, dir: 'rtl' | 'ltr') => (
    <InputField label={label} error={err(k)} value={d[k]} dir={dir} maxLength={TITLE_MAX} onChange={(e) => edit(k, e.target.value)} />
  );
  const area = (k: 'bodyAr' | 'bodyEn', label: string, dir: 'rtl' | 'ltr') => (
    <FormField label={label} hint={t('form.bodyHint', { max: BODY_MAX })} error={err(k)}>
      {({ id: fid, describedBy, invalid }) => (
        <textarea id={fid} dir={dir} rows={3} maxLength={BODY_MAX} aria-describedby={describedBy} aria-invalid={invalid || undefined} value={d[k]} onChange={(e) => edit(k, e.target.value)} className={cn(fieldClass(invalid), 'h-auto py-s12')} />
      )}
    </FormField>
  );
  const scheduledInstant = d.scheduledAt ? instantOf(d.scheduledAt) : '';
  const reach = count === null ? '—' : count.toLocaleString(locale === 'en' ? 'en' : 'ar-SA-u-nu-latn');

  return (
    <>
      {header(c && <Button variant="secondary" onClick={() => setConfirm('delete')}>{t('delete')}</Button>)}
      <div className="flex w-full items-start gap-s24 max-xl:flex-col">
        <form ref={formRef} noValidate className={cn(card, 'flex-1')} onSubmit={(e) => (e.preventDefault(), void submit(true))}>
          <h2 className="text-h3 text-ink">{t('details')}</h2>
          <div className="grid grid-cols-2 gap-s16 max-md:grid-cols-1">
            {text('titleAr', t('form.titleAr'), 'rtl')}
            {text('titleEn', t('form.titleEn'), 'ltr')}
          </div>
          <div className="grid grid-cols-2 gap-s16 max-md:grid-cols-1">
            <FormField label={t('form.segment')} hint={count === null ? '—' : t('form.reach', { count, n: reach })}>
              {({ id: fid, describedBy }) => (
                <Select id={fid} field aria-describedby={describedBy} value={d.segment.kind} onChange={(e) => edit('segment.kind', e.target.value)}>
                  {SEGMENT_KINDS.map((k) => <option key={k} value={k}>{t(`segmentKinds.${k}`)}</option>)}
                </Select>
              )}
            </FormField>
            {d.segment.kind === 'ordered_within_days' && <InputField label={t('form.days')} inputMode="numeric" error={err('segment.days')} value={d.segment.days} onChange={(e) => edit('segment.days', e.target.value)} />}
            {d.segment.kind === 'city' && <InputField label={t('form.city')} maxLength={60} error={err('segment.city')} value={d.segment.city} onChange={(e) => edit('segment.city', e.target.value)} />}
            {d.segment.kind === 'loyalty_tier' && (
              <FormField label={t('form.tier')}>
                {({ id: fid }) => (
                  <Select id={fid} field value={d.segment.tier} onChange={(e) => edit('segment.tier', e.target.value)}>
                    {TIERS.map((k) => <option key={k} value={k}>{t(`segments.tiers.${k}`)}</option>)}
                  </Select>
                )}
              </FormField>
            )}
          </div>
          {area('bodyAr', t('form.bodyAr'), 'rtl')}
          {area('bodyEn', t('form.bodyEn'), 'ltr')}
          <div className="grid grid-cols-2 gap-s16 max-md:grid-cols-1">
            <FormField label={t('form.link')} hint={t('form.linkHint')}>
              {({ id: fid, describedBy }) => (
                <Select id={fid} field aria-describedby={describedBy} value={d.link.kind} onChange={(e) => edit('link.kind', e.target.value)}>
                  <option value="">{t('form.noLink')}</option>
                  <option value="product">{t('form.product')}</option>
                  <option value="category">{t('form.category')}</option>
                </Select>
              )}
            </FormField>
            {d.link.kind && (
              <FormField label={t(d.link.kind === 'product' ? 'form.product' : 'form.category')} error={err('link.id') ?? err('link')}>
                {({ id: fid, invalid }) => (
                  // The marketing permission's link targets (QA G-5): searched, the saved one named by id.
                  <TargetSelect key={d.link.kind} id={fid} invalid={invalid} type={d.link.kind as 'product' | 'category'} value={d.link.id} pickLabel={t('form.choose')} onChange={(v) => edit('link.id', v)} />
                )}
              </FormField>
            )}
          </div>
          <FormField label={t('form.schedule')} hint={t('form.scheduleHint')} error={err('scheduledAt')}>
            {({ id: fid, describedBy, invalid }) => (
              <DateTimeInput id={fid} aria-describedby={describedBy} invalid={invalid} timeLabel={t('form.time')} defaultTime="10:00" value={d.scheduledAt} onChange={(v) => edit('scheduledAt', v)} />
            )}
          </FormField>
          {scheduledInstant && inQuietHours(scheduledInstant) && <Notice tone="warning" role="status" text={t('quietShift')} />}
          {count === 0 && <Notice tone="warning" role="status" text={t('noAudience')} />}
          <div className="sticky bottom-0 z-10 flex flex-wrap justify-end gap-s12 border-t border-line bg-paper py-s12">
            <Button variant="secondary" disabled={!!busy} loading={busy === 'save'} onClick={() => void submit(false)}>{t('saveDraft')}</Button>
            <Button type="submit" disabled={!!busy || count === 0} loading={busy === 'send'}>{t(d.scheduledAt ? 'schedule' : 'send')}</Button>
          </div>
        </form>
        <aside aria-label={t('preview.title')} className="flex min-w-0 flex-col gap-s16 break-words xl:sticky xl:top-s24 xl:w-[340px] xl:shrink-0 max-xl:w-full">
          <h2 className="text-h3 text-ink">{t('preview.title')}</h2>
          <div className="flex flex-col gap-s4 rounded-md bg-sand p-s16">
            <p className="text-label-m font-bold text-ink">{t('preview.app')}</p>
            <p className="text-label-m text-ink">{d.titleAr || t('preview.titlePlaceholder')}</p>
            <p className="text-body-m text-ink-2">{d.bodyAr || t('preview.bodyPlaceholder')}</p>
          </div>
          <p className="text-body-m text-ink-2">{count === null ? '—' : t('preview.reach', { count, n: reach })}</p>
          <Notice tone="info" icon={Info} text={t('rules')} />
        </aside>
      </div>
      <ConfirmDialog open={confirm === 'send'} onOpenChange={(o) => !o && setConfirm(null)} title={t('sendTitle')} body={count ? t('sendBody', { count, n: reach }) : t('sendBodyPlain')} confirmLabel={t('sendNow')} cancelLabel={t('back')} loading={busy === 'send'} onConfirm={() => void submit(true, true)} />
      <ConfirmDialog open={confirm === 'delete'} onOpenChange={(o) => !o && setConfirm(null)} title={t('deleteTitle')} body={t('deleteBody', { title })} confirmLabel={t('delete')} cancelLabel={t('keep')} destructive loading={busy === 'delete'} onConfirm={() => void act('delete')} />
    </>
  );
}

/** The message key of a field error (messages `campaigns.errors.*`). */
function errorKey(path: string, constraint: string) {
  if (path === 'scheduledAt') return 'inFuture';
  if (path.startsWith('segment.days')) return 'days';
  if (path.startsWith('segment.city')) return 'city';
  if (path.startsWith('link')) return 'link';
  if (path.startsWith('title')) return constraint === 'too_big' || constraint === 'maxLength' ? 'titleMax' : 'required';
  if (path.startsWith('body')) return constraint === 'too_big' || constraint === 'maxLength' ? 'bodyMax' : 'required';
  return 'invalid';
}
