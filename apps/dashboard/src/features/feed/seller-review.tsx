'use client';

// No Figma frame (moderation.md §5.2, manager decision): built on the store review pattern (admin-vendors/vendor-review.tsx):
// detail cards, a decision card from `allowedActions`, ConfirmDialog for approve and reject with a reason.
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useState } from 'react';
import { BackButton } from '@/components/shell/back-button';
import { PageHeader } from '@/components/shell/page-header';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { InputField } from '@/components/ui/form-field';
import { Skeleton } from '@/components/ui/skeleton';
import { StateCard } from '@/components/ui/state-card';
import { toast } from '@/components/ui/toast';
import { fieldErrors } from '@/features/catalog/client';
import { nameOf } from '@/features/orders/format';
import { Link } from '@/i18n/navigation';
import { at, dayOf } from '@/lib/date';
import { ApiError, PERMISSION_DENIED, failedState, panelFetch } from '@/lib/panel-fetch';
import { Kv } from './kv';
import { APPLICATION_BADGE, Phone } from './sellers-list';
import { FEATURE_DISABLED, FEED_CHANGED, NOTE_MAX, REJECTION_CODES, isMediaUrl, nameOr, noteFor, type RejectionCode, type SellerApplication } from './types';

const card = 'flex w-full flex-col gap-s16 rounded-md border border-line bg-paper p-s24 max-md:p-s16';
type Dialog = 'approve' | 'reject' | null;

/** One seller application: GET /v1/admin/feed/seller-applications/:id, then approve or reject (§5.2). */
export function SellerReview({ id }: { id: string }) {
  const t = useTranslations('feed');
  const ts = useTranslations('state');
  const locale = useLocale();
  const [data, setData] = useState<SellerApplication | 'loading' | 'error' | 'denied' | 'soon' | 'notFound' | 'missing'>('loading');
  const [dialog, setDialog] = useState<Dialog>(null);
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState<RejectionCode | null>(null);
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<{ code?: string; note?: string }>({});

  const load = useCallback(async (quiet = false) => {
    if (!quiet) setData('loading');
    try {
      setData(await panelFetch<SellerApplication>('admin', `/api/admin/feed/seller-applications/${id}`));
    } catch (e) {
      const c = e instanceof ApiError ? e.code : '';
      setData(c === 'NOT_FOUND' ? 'notFound' : c === FEATURE_DISABLED ? 'missing' : failedState(e));
    }
  }, [id]);
  useEffect(() => void load(), [load]);

  const a = typeof data === 'object' ? data : null;
  const header = <PageHeader breadcrumb={a ? t('sellers.reviewBreadcrumb', { name: nameOr(t, a.applicant.name) }) : t('sellers.breadcrumb')} title={a ? nameOr(t, a.applicant.name) : t('sellers.reviewTitle')} />;

  if (!a) {
    return (
      <>
        {header}
        {data === 'loading' && (
          <div role="status" aria-label={ts('loading')} className="flex w-full flex-col gap-s24">
            <Skeleton className="h-[160px]" />
            <Skeleton className="h-[160px]" />
          </div>
        )}
        {data === 'error' && <StateCard kind="error" title={t('sellers.reviewError.title')} body={t('sellers.reviewError.body')} action={<Button onClick={() => void load()}>{t('retry')}</Button>} />}
        {data === 'denied' && <StateCard kind="denied" title={t('sellers.denied.title')} body={t('sellers.denied.body')} action={<BackButton label={ts('denied.action')} panel="admin" />} />}
        {data === 'soon' && <StateCard kind="soon" title={ts('soon.title')} body={ts('soon.body')} />}
        {data === 'missing' && <StateCard kind="search" title={ts('notFound.title')} body={ts('notFound.body')} />}
        {data === 'notFound' && (
          <StateCard kind="search" title={t('sellers.notFound.title')} body={t('sellers.notFound.body')}
            action={<Link href="/admin/feed/sellers" className={buttonVariants({ variant: 'secondary' })}>{t('sellers.notFound.action')}</Link>} />
        )}
      </>
    );
  }

  const name = nameOr(t, a.applicant.name);
  const open = (d: Dialog) => {
    setCode(null);
    setNote('');
    setErrors({});
    setDialog(d);
  };

  async function confirm() {
    let body: object = {};
    if (dialog === 'reject') {
      const n = noteFor(code ?? '', note);
      const e = { code: code ? undefined : t('sellers.rejectDialog.codeRequired'), note: n.missing ? t('noteRequired') : undefined };
      setErrors(e);
      if (e.code || e.note) return;
      body = { reasonCode: code, note: n.note };
    }
    setBusy(true);
    try {
      const next = await panelFetch<SellerApplication>('admin', `/api/admin/feed/seller-applications/${id}/${dialog}`, { method: 'POST', body: JSON.stringify(body) });
      setData(next);
      setDialog(null);
      window.dispatchEvent(new Event(FEED_CHANGED));
      toast('success', t(dialog === 'approve' ? 'sellers.toast.approved' : 'sellers.toast.rejected', { name }));
    } catch (e) {
      const f = fieldErrors(e);
      if (f && dialog === 'reject') return setErrors({ code: f.reasonCode && t('sellers.rejectDialog.codeRequired'), note: f.note && t('noteRequired') });
      setDialog(null);
      const c = e instanceof ApiError ? e.code : '';
      if (c === PERMISSION_DENIED) return setData('denied');
      if (c === FEATURE_DISABLED) return setData('missing');
      // SELLER_APPLICATION_NOT_PENDING: someone decided first; the API's message, then what it holds now.
      toast('error', c === 'SELLER_APPLICATION_NOT_PENDING' ? ((e as ApiError).serverMessage ?? t('sellers.toast.notPending')) : (e instanceof ApiError && e.serverMessage) || t('sellers.toast.failed'));
      if (c === 'SELLER_APPLICATION_NOT_PENDING' || c === 'NOT_FOUND') {
        void load(true);
        window.dispatchEvent(new Event(FEED_CHANGED));
      }
    } finally {
      setBusy(false);
    }
  }

  const canApprove = a.allowedActions.includes('approve');
  const canReject = a.allowedActions.includes('reject');

  return (
    <>
      {header}
      <div className="flex w-full items-start gap-s24 max-lg:flex-col max-lg:items-stretch">
        <div className="flex min-w-0 flex-1 flex-col gap-s24">
          <section className={card}>
            <h2 className="text-h2 text-ink">{t('sellers.applicant')}</h2>
            <dl className="flex flex-col gap-s12">
              <Kv k={t('sellers.name')} v={name} />
              <Kv k={t('sellers.phone')} v={<Phone value={a.applicant.phone} />} />
              <Kv k={t('sellers.isSeller')} v={<Badge type={a.applicant.isFeedSeller ? 'success' : 'neutral'}>{t(a.applicant.isFeedSeller ? 'sellers.yes' : 'sellers.no')}</Badge>} />
            </dl>
            {a.applicant.feedBanned && (
              <p className="flex flex-wrap items-center gap-s8 rounded-sm bg-danger-bg px-s12 py-s8 text-body-m text-danger">
                <Badge type="danger">{t('sellers.banned')}</Badge>
                {t('sellers.bannedNote')}
              </p>
            )}
          </section>
          <section className={card}>
            <h2 className="text-h2 text-ink">{t('sellers.business')}</h2>
            <dl className="flex flex-col gap-s12">
              <Kv k={t('sellers.cols.business')} v={a.businessName} />
              <Kv k={t('sellers.cols.cr')} v={a.crNumber ? <bdi dir="ltr">{a.crNumber}</bdi> : t('sellers.noCr')} />
              <Kv k={t('sellers.cols.city')} v={a.city} />
              <Kv k={t('sellers.types')} v={
                <span className="flex flex-wrap justify-end gap-s4">{a.types.map((x) => <Badge key={x.id} type="neutral">{nameOf(x.name, locale)}</Badge>)}</span>
              } />
              <Kv k={t('sellers.cols.date')} v={dayOf(a.createdAt, locale)} />
            </dl>
            {a.notes && (
              <div className="flex flex-col gap-s8">
                <h3 className="text-label-m text-ink-2">{t('sellers.notes')}</h3>
                <p className="whitespace-pre-line text-body-m text-ink">{a.notes}</p>
              </div>
            )}
          </section>
          <section className={card}>
            <h2 className="text-h2 text-ink">{t('sellers.document')}</h2>
            {a.document && isMediaUrl(a.document.url) ? (
              // A short-lived signed URL (moderation.md §5.2), signed again on every read: opened as is, never cached.
              <a href={a.document.url} target="_blank" rel="noopener noreferrer" aria-label={t('sellers.openDocument')} className="self-start">
                {/* eslint-disable-next-line @next/next/no-img-element -- a private-bucket signed URL, not for next/image */}
                <img src={a.document.url} alt={t('sellers.document')} className="max-h-[320px] max-w-full rounded-md border border-line object-contain" />
              </a>
            ) : (
              <p className="text-body-m text-ink-2">{t('sellers.noDocument')}</p>
            )}
          </section>
        </div>

        <aside className="flex w-[360px] shrink-0 flex-col gap-s24 max-lg:w-full">
          <section className={card} aria-label={t('sellers.decision')}>
            <h2 className="text-h2 text-ink">{t('sellers.decision')}</h2>
            <dl className="flex flex-col gap-s12">
              <Kv k={t('sellers.cols.status')} v={<Badge type={APPLICATION_BADGE[a.status]}>{t(`applicationStatus.${a.status}`)}</Badge>} />
              {a.decidedAt && <Kv k={t('sellers.decidedAt')} v={at(a.decidedAt, locale)} />}
              {a.decidedBy && <Kv k={t('sellers.decidedBy')} v={nameOr(t, a.decidedBy.name)} />}
              {a.rejectionReasonCode && <Kv k={t('sellers.rejectionReason')} v={t(`rejection.${a.rejectionReasonCode}`)} />}
              {a.rejectionNote && <Kv k={t('sellers.rejectionNote')} v={a.rejectionNote} />}
            </dl>
            {canApprove && <Button className="w-full" onClick={() => open('approve')}>{t('sellers.approve')}</Button>}
            {canReject && <Button variant="secondary" className="w-full" onClick={() => open('reject')}>{t('sellers.reject')}</Button>}
          </section>
        </aside>
      </div>

      <ConfirmDialog
        open={dialog !== null}
        onOpenChange={(o) => !o && !busy && setDialog(null)}
        title={dialog ? t(`sellers.${dialog}Dialog.title`, { name }) : ''}
        body={dialog === 'approve' ? t(a.applicant.feedBanned ? 'sellers.approveDialog.bodyBanned' : 'sellers.approveDialog.body') : dialog ? t('sellers.rejectDialog.body') : ''}
        confirmLabel={dialog ? t(`sellers.${dialog}Dialog.confirm`) : undefined}
        destructive={dialog === 'reject'}
        loading={busy}
        wide={dialog === 'reject'}
        onConfirm={() => void confirm()}
      >
        {dialog === 'reject' && (
          <>
            <div className="flex flex-col gap-s8">
              <div role="group" aria-label={t('sellers.rejectDialog.codeLabel')} className="flex flex-wrap gap-s8">
                {REJECTION_CODES.map((c) => (
                  <Chip key={c} selected={code === c} onClick={() => { setCode(c); setErrors({}); }}>
                    {t(`rejection.${c}`)}
                  </Chip>
                ))}
              </div>
              {errors.code && <p role="alert" className="text-body-m text-danger">{errors.code}</p>}
            </div>
            <InputField
              label={t('sellers.rejectDialog.noteLabel')}
              hint={t(code === 'other' ? 'sellers.rejectDialog.noteHintRequired' : 'sellers.rejectDialog.noteHint', { max: NOTE_MAX })}
              error={errors.note}
              maxLength={NOTE_MAX}
              value={note}
              onChange={(e) => { setNote(e.target.value); setErrors(({ code: c }) => ({ code: c })); }}
            />
          </>
        )}
      </ConfirmDialog>
    </>
  );
}
