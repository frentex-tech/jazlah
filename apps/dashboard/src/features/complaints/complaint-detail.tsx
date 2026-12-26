'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useState } from 'react';
import { BackButton } from '@/components/shell/back-button';
import { PageHeader } from '@/components/shell/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { FormField, InputField, fieldClass } from '@/components/ui/form-field';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { StateCard } from '@/components/ui/state-card';
import { toast } from '@/components/ui/toast';
import { Link } from '@/i18n/navigation';
import { dayOf } from '@/lib/date';
import { halalasOf, sar, sarInput } from '@/lib/money';
import { ApiError, failedState, NOT_IMPLEMENTED, panelFetch, PERMISSION_DENIED } from '@/lib/panel-fetch';
import { cn } from '@/lib/utils';
import { PRIORITY_BADGE, STATUS_BADGE } from './complaints-list';
import { DESTINATIONS, NOTE_MAX, resolveErrors, type Assignee, type Complaint, type Destination } from './types';
import { useCan } from '@/features/staff/me-context';

const card = 'flex w-full flex-col gap-s12';
type Dialog = { kind: 'refund'; amount: string; destination: Destination } | { kind: 'reply' } | { kind: 'reject' } | { kind: 'escalate' } | null;

/**
 * CAN-DSH-1: «الشكوى #…» (135:54034 and its states 135:54150 resolved, 135:54294 loading, 135:54403 not found, 135:54557
 * error, 135:54671 not allowed). The reply card's text is the note the customer gets: «استرجاع» resolves with a refund
 * (card or wallet, up to what can still be refunded), «إرسال الرد» resolves without one, «رفض» rejects (no frame: the reply card's
 * ghost button). «المسؤول» assigns; «تصعيد» makes it urgent. The wallet link shows while the `wallet` flag is on.
 */
export function ComplaintDetail({ id, wallet }: { id: string; wallet: boolean }) {
  const t = useTranslations('complaints');
  const ts = useTranslations('state');
  const locale = useLocale();
  const url = `/api/admin/complaints/${id}`;
  const [c, setC] = useState<Complaint | 'loading' | 'error' | 'denied' | 'soon' | 'missing'>('loading');
  const [assignees, setAssignees] = useState<Assignee[]>([]);
  const [note, setNote] = useState('');
  const [dialog, setDialog] = useState<Dialog>(null);
  const [shown, setShown] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setC('loading');
    try {
      setC(await panelFetch<Complaint>('admin', url));
    } catch (e) {
      setC(e instanceof ApiError && e.code === 'NOT_FOUND' ? 'missing' : failedState(e));
    }
  }, [url]);
  useEffect(() => void load(), [load]);
  const people = useCan('complaints'); // the picker is the complaints area's (QA U-22, #689)
  useEffect(() => {
    if (people) panelFetch<Assignee[]>('admin', '/api/admin/complaints/assignees').then(setAssignees, () => {});
  }, [people]);

  async function act(path: string, init: RequestInit, done: string) {
    setBusy(true);
    try {
      setC(await panelFetch<Complaint>('admin', path, init));
      toast('success', done);
      setDialog(null);
      setShown(false);
    } catch (e) {
      const code = e instanceof ApiError ? e.code : '';
      if (code === 'COMPLAINT_NOT_OPEN') {
        toast('error', t('notOpen'));
        setDialog(null);
        void load();
      } else if (code === 'REFUND_EXCEEDS_PAID') {
        toast('error', t('exceeds'));
        void load();
      } else toast('error', code === NOT_IMPLEMENTED ? ts('soon.toast') : code === PERMISSION_DENIED ? t('denied') : t('failed'));
    } finally {
      setBusy(false);
    }
  }

  const header = (o?: Complaint) => (
    <PageHeader
      breadcrumb={t('detailBreadcrumb', { number: o ? `#${o.number}` : '' })}
      title={o ? t('detailTitle', { number: `#${o.number}` }) : t('title')}
      actions={
        o?.status === 'pending' && (
          <>
            {o.priority !== 'urgent' && <Button variant="secondary" onClick={() => setDialog({ kind: 'escalate' })}>{t('escalate')}</Button>}
            <Button disabled={o.order.refundableHalalas === 0} onClick={() => open({ kind: 'refund', amount: sarInput(o.order.refundableHalalas), destination: 'card' })}>{t('refund')}</Button>
          </>
        )
      }
    />
  );

  if (typeof c !== 'object') {
    return (
      <>
        {header()}
        {c === 'loading' && (
          <div role="status" aria-label={t('loading')} className="flex w-full items-start gap-s24 max-lg:flex-col">
            <Skeleton className="h-[341px] min-w-0 flex-1 max-lg:w-full" />
            <Skeleton className="h-[280px] w-[378px] max-lg:w-full" />
          </div>
        )}
        {c === 'missing' && <StateCard kind="search" title={t('missing.title')} body={t('missing.body')} action={<Link href="/admin/complaints" className="inline-flex min-h-11 items-center text-label-m text-ember">{t('missing.action')}</Link>} />}
        {c === 'error' && <StateCard kind="error" title={t('error.title')} body={t('error.body')} action={<Button onClick={() => void load()}>{ts('error.action')}</Button>} />}
        {c === 'denied' && <StateCard kind="denied" title={ts('denied.title')} body={ts('denied.body')} action={<BackButton label={ts('denied.action')} panel="admin" />} />}
        {c === 'soon' && <StateCard kind="soon" title={ts('soon.title')} body={ts('soon.body')} />}
      </>
    );
  }

  const total = c.order.totalHalalas;
  const refundable = c.order.refundableHalalas;
  const refund = dialog?.kind === 'refund' ? halalasOf(dialog.amount) : 0;
  const errors = resolveErrors({ refundHalalas: refund, note }, refundable);
  const noteError = shown && errors.note ? t(`errors.note.${errors.note}`) : undefined;
  const open = (d: Dialog) => {
    setShown(true);
    if (d?.kind !== 'escalate' && errors.note) return; // the reply comes first: its field shows why
    setShown(false);
    setDialog(d);
  };
  const confirm = () => {
    if (!dialog) return;
    const post = (body: object): RequestInit => ({ method: 'POST', body: JSON.stringify(body) });
    if (dialog.kind === 'escalate') return void act(url, { method: 'PATCH', body: JSON.stringify({ priority: 'urgent' }) }, t('escalated'));
    if (dialog.kind === 'reject') return void act(`${url}/reject`, post({ replyToCustomer: note.trim() }), t('rejected'));
    if (dialog.kind === 'reply') return void act(`${url}/resolve`, post({ refundHalalas: 0, replyToCustomer: note.trim() }), t('replied'));
    setShown(true);
    if (errors.refund) return;
    void act(`${url}/resolve`, post({ refundHalalas: refund, ...(refund! > 0 && { destination: dialog.destination }), replyToCustomer: note.trim() }), t('refunded', { amount: sar(refund!, locale) }));
  };

  return (
    <>
      {header(c)}
      <div className="flex w-full items-start gap-s24 max-lg:flex-col max-lg:items-stretch">
        <div className="flex min-w-0 flex-1 flex-col gap-s24">
          <section className={card}>
            <h2 className="text-h2 text-ink">{t('detailTitle', { number: `#${c.number}` })}</h2>
            <div className="flex flex-wrap gap-s8">
              <Badge type={PRIORITY_BADGE[c.priority]}>{t(`priorities.${c.priority}`)}</Badge>
              <Badge type={STATUS_BADGE[c.status]}>{t(`statuses.${c.status}`)}</Badge>
            </div>
            <p className="text-label-m text-ink-2">{t(`reasons.${c.reason}`)}</p>
            <p className="text-body-l text-ink">{c.text}</p>
            {c.photoUrls.length > 0 && (
              <ul aria-label={t('photos')} className="grid grid-cols-3 gap-s12 max-sm:gap-s8">
                {c.photoUrls.map((url, i) => (
                  <li key={url}>
                    <a href={url} target="_blank" rel="noreferrer" aria-label={t('photo', { n: i + 1 })}>
                      {/* eslint-disable-next-line @next/next/no-img-element -- the API's signed media URL, shown as is */}
                      <img src={url} alt="" className="h-[150px] w-full rounded-md object-cover max-sm:h-24" />
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {c.status !== 'pending' ? (
            <section className={card}>
              <h2 className="text-h3 text-ink">
                {c.status === 'rejected' ? t('resolution.rejected') : c.refundHalalas > 0 ? t('resolution.refund', { amount: sar(c.refundHalalas, locale) }) : t('resolution.reply')}
              </h2>
              <p className="text-body-m text-ink-2">
                {[c.refundHalalas > 0 && t(`resolution.to.${c.refundDestination ?? 'card'}`), c.resolvedAt && t('resolution.at', { date: dayOf(c.resolvedAt, locale) })].filter(Boolean).join(' ')}
              </p>
              {c.replyToCustomer && <p className="text-body-m text-ink">«{c.replyToCustomer}»</p>}
            </section>
          ) : (
            <section className={cn(card, 'rounded-md border border-line p-s16')} aria-labelledby="reply-title">
              <h2 id="reply-title" className="text-h3 text-ink">{t('reply.title')}</h2>
              <FormField label={t('reply.label')} error={noteError}>
                {({ id: fid, describedBy, invalid }) => (
                  <textarea
                    id={fid}
                    aria-describedby={describedBy}
                    aria-invalid={invalid || undefined}
                    rows={1}
                    maxLength={NOTE_MAX}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    className={cn(fieldClass(invalid), 'h-auto min-h-[52px] resize-y py-[13px] focus:py-[12px]')}
                  />
                )}
              </FormField>
              <div className="flex flex-wrap justify-end gap-s12">
                <Button size="S" variant="ghost" onClick={() => open({ kind: 'reject' })}>{t('reject')}</Button>
                <Button size="S" variant="secondary" onClick={() => open({ kind: 'reply' })}>{t('reply.send')}</Button>
                <Button size="S" disabled={refundable === 0} onClick={() => open({ kind: 'refund', amount: sarInput(refundable), destination: 'card' })}>{t('refundAmount', { amount: sar(refundable, locale) })}</Button>
              </div>
            </section>
          )}
        </div>

        <aside className={cn(card, 'w-[378px] shrink-0 tabular-nums max-lg:w-full')}>
          <h2 className="text-h3 text-ink">{t('order.title')}</h2>
          <dl className="flex flex-col gap-s16">
            <Row label={t('order.customer')} value={c.customer.name ?? '—'} />
            <Row label={t('order.order')} value={<Link href={`/admin/orders/${c.order.id}`} className="inline-flex min-h-11 items-center text-ember"><bdi dir="ltr">#{c.order.number}</bdi></Link>} />
            <Row label={t('order.store')} value={c.order.vendorName} />
            <Row label={t('order.amount')} value={sar(total, locale)} />
            <Row label={t('order.date')} value={dayOf(c.createdAt, locale)} />
            <div className="flex items-center justify-between gap-s12 text-body-m">
              <dt className="text-ink-2">{t('order.assignee')}</dt>
              <dd>
                {c.status === 'pending' && assignees.length > 0 ? (
                  <Select
                    aria-label={t('order.assignee')}
                    value={c.assignee?.id ?? ''}
                    disabled={busy}
                    onChange={(e) => void act(`${url}/assign`, { method: 'POST', body: JSON.stringify({ staffUserId: e.target.value || null }) }, t(e.target.value ? 'assigned' : 'unassignedToast'))}
                    className="h-11 w-[180px] text-body-m"
                  >
                    <option value="">{t('unassigned')}</option>
                    {assignees.map((a) => (
                      <option key={a.id} value={a.id}>{a.name}</option>
                    ))}
                  </Select>
                ) : (
                  <span className="text-ink">{c.assignee?.name ?? t('unassigned')}</span>
                )}
              </dd>
            </div>
          </dl>
          {wallet && <Link href={`/admin/customers/${c.customer.id}/wallet`} className="inline-flex min-h-11 items-center text-label-m text-ember">{t('wallet')}</Link>}
        </aside>
      </div>

      <ConfirmDialog
        wide={dialog?.kind === 'refund'}
        open={!!dialog}
        onOpenChange={(o) => !o && !busy && setDialog(null)}
        title={dialog ? t(`dialog.${dialog.kind}.title`) : ''}
        body={dialog ? t(`dialog.${dialog.kind}.body`, { total: sar(total, locale) }) : undefined}
        confirmLabel={dialog ? t(`dialog.${dialog.kind}.confirm`) : undefined}
        destructive={dialog?.kind === 'reject'}
        loading={busy}
        onConfirm={confirm}
      >
        {dialog?.kind === 'refund' && (
          <>
            <InputField
              label={t('dialog.refund.amount')}
              hint={t('dialog.refund.max', { total: sar(refundable, locale) })}
              error={shown && errors.refund ? t(`errors.refund.${errors.refund}`, { total: sar(refundable, locale) }) : undefined}
              inputMode="decimal"
              dir="ltr"
              className="rtl:text-end"
              value={dialog.amount}
              onChange={(e) => setDialog({ ...dialog, amount: e.target.value })}
            />
            <Select aria-label={t('dialog.refund.destination')} value={dialog.destination} onChange={(e) => setDialog({ ...dialog, destination: e.target.value as Destination })}>
              {DESTINATIONS.map((d) => (
                <option key={d} value={d}>{t(`destinations.${d}`)}</option>
              ))}
            </Select>
          </>
        )}
      </ConfirmDialog>
    </>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-s12 text-body-m">
      <dt className="text-ink-2">{label}</dt>
      <dd className="text-end text-ink">{value}</dd>
    </div>
  );
}
