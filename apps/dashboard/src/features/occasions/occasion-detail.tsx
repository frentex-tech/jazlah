'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useState } from 'react';
import { BackButton } from '@/components/shell/back-button';
import { PageHeader } from '@/components/shell/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { FormField, InputField, fieldClass } from '@/components/ui/form-field';
import { Notice } from '@/components/ui/notice';
import { RowLink } from '@/components/ui/row-link';
import { Skeleton } from '@/components/ui/skeleton';
import { StateCard } from '@/components/ui/state-card';
import { StatusTimeline } from '@/components/ui/status-timeline';
import { toast } from '@/components/ui/toast';
import { fieldErrors } from '@/features/catalog/client';
import { hm, nameOf } from '@/features/orders/format';
import { longDay } from '@/lib/calendar';
import { cancelReason } from '@/lib/cancel-reason';
import { dayOf, timeOf } from '@/lib/date';
import { halalasOf, sar, sarInput } from '@/lib/money';
import { ApiError, failedState, panelFetch, PERMISSION_DENIED } from '@/lib/panel-fetch';
import { cn } from '@/lib/utils';
import { STATUS_BADGE } from './occasions-list';
import { type AdminOccasion, coveredByAnimal, FEATURE_DISABLED, QUOTE, REASON } from './types';

const box = 'flex w-full flex-col gap-s12 border-b border-line pb-s20 tabular-nums';
type Draft = { unit: string; services: string; delivery: string; note: string };
type DraftKey = keyof Draft;
const FIELD: Record<string, DraftKey> = { carcassUnitHalalas: 'unit', servicesHalalas: 'services', deliveryHalalas: 'delivery', note: 'note' };

function Kv({ k, v, strong }: { k: string; v: React.ReactNode; strong?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-s12">
      <dt className="text-body-m text-ink-2">{k}</dt>
      <dd className={cn('text-end text-ink', strong ? 'text-label-m' : 'text-body-m')}>{v}</dd>
    </div>
  );
}

/** The quote form's start: the last quote (re-quoting an expired one), else the estimate's unit price and delivery. */
function draftOf(o: AdminOccasion): Draft {
  const units = new Set(o.lines.map((l) => l.estimateUnitPriceHalalas));
  const delivery = o.breakdown.find((b) => b.kind === 'delivery')?.amountHalalas ?? 0;
  return {
    unit: o.quote?.carcassUnitHalalas != null ? sarInput(o.quote.carcassUnitHalalas) : units.size === 1 ? sarInput([...units][0]!) : '',
    services: sarInput(o.quote?.servicesHalalas ?? 0),
    delivery: sarInput(o.quote?.deliveryHalalas ?? delivery),
    note: o.quote?.note ?? '',
  };
}

/** «مراجعة الطلب» (Occasions/Pricing of 63-OCC-DES-1) on the admin detail (§5.2). Actions only as `allowedActions` lists them. */
export function OccasionDetail({ id }: { id: string }) {
  const t = useTranslations('occasions');
  const ts = useTranslations('state');
  const tp = useTranslations('catalog.form.packaging');
  const locale = useLocale();
  const [o, setO] = useState<AdminOccasion | 'loading' | 'error' | 'denied' | 'soon' | 'missing' | 'disabled'>('loading');
  const [draft, setDraft] = useState<Draft>({ unit: '', services: '', delivery: '', note: '' });
  const [errors, setErrors] = useState<Partial<Record<DraftKey, string>>>({});
  const [busy, setBusy] = useState<'quote' | 'reject' | null>(null);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState<string>();

  const show = (d: AdminOccasion) => {
    setO(d);
    setDraft(draftOf(d));
    setErrors({});
  };
  const load = useCallback(async () => {
    setO('loading');
    try {
      show(await panelFetch<AdminOccasion>('admin', `/api/admin/occasions/${id}`));
    } catch (e) {
      const code = e instanceof ApiError ? e.code : '';
      setO(code === 'NOT_FOUND' ? 'missing' : code === FEATURE_DISABLED ? 'disabled' : failedState(e));
    }
  }, [id]);
  useEffect(() => void load(), [load]);

  const tc = useTranslations('cancelReasons');
  // The order's cancel note is copied to the request (QA r4 N-7): a code the API wrote reads in words.
  const said = (r: string) => { const p = cancelReason(r); return p.code ? [tc(p.code), p.text].filter(Boolean).join(' · ') : r; };
  const at = (iso: string) => `${dayOf(iso, locale)} · ${timeOf(iso, locale)}`;
  const range = { min: sarInput(QUOTE.min), max: (QUOTE.max / 100).toLocaleString('en') };

  /** A failed action: field errors, not allowed now (the page re-reads), denied, or a toast. */
  function failed(e: unknown) {
    const fields = fieldErrors(e);
    if (fields) {
      setErrors(Object.fromEntries(Object.keys(fields).filter((k) => k in FIELD).map((k) => [FIELD[k]!, k === 'note' ? t('detail.errors.note') : t('detail.errors.range', range)])));
      if (fields.reason) setReasonError(t('detail.errors.reason'));
    } else if (e instanceof ApiError && (e.code === 'QUOTE_NOT_ALLOWED' || e.code === 'OCCASION_ACTION_NOT_ALLOWED')) {
      toast('error', t('detail.notAllowed'));
      setRejecting(false);
      void load();
    } else if (e instanceof ApiError && coveredByAnimal(e) !== undefined) {
      // #1068: the linked animal's deposit and credit already cover the total; the details say how much.
      const prepaid = coveredByAnimal(e);
      toast('error', t('detail.errors.coveredByAnimal', { amount: prepaid == null ? '—' : sar(prepaid, locale) }));
    } else if (e instanceof ApiError && (e.code === PERMISSION_DENIED || e.code === FEATURE_DISABLED)) {
      // The area or the flag was taken away mid-session: the page shows why, with nothing left open over it.
      setRejecting(false);
      if (e.code === FEATURE_DISABLED) toast('error', t('disabled.title'));
      setO(e.code === PERMISSION_DENIED ? 'denied' : 'disabled');
    // A code with no text of our own (OCCASION_COOKING_MIXED on an old request, say) says what the API says.
    } else toast('error', (e instanceof ApiError && e.serverMessage) || t('detail.failed'));
  }

  async function sendQuote() {
    const amount = (k: 'unit' | 'services' | 'delivery') => halalasOf(draft[k]);
    const next: Partial<Record<DraftKey, string>> = {};
    for (const k of ['unit', 'services', 'delivery'] as const) {
      const v = amount(k);
      if (v === null) next[k] = t('detail.errors.amount');
      else if (k === 'unit' && v < 1) next[k] = t('detail.errors.unitMin');
      else if (v > QUOTE.max) next[k] = t('detail.errors.range', range);
    }
    if (draft.note.length > QUOTE.note) next.note = t('detail.errors.note');
    setErrors(next);
    if (Object.keys(next).length || busy) return;
    setBusy('quote');
    try {
      const body = { carcassUnitHalalas: amount('unit'), servicesHalalas: amount('services'), deliveryHalalas: amount('delivery'), ...(draft.note.trim() && { note: draft.note.trim() }) };
      // The answer is the next GET's body (K-2): shown as it comes, no re-read.
      show(await panelFetch<AdminOccasion>('admin', `/api/admin/occasions/${id}/quote`, { method: 'POST', body: JSON.stringify(body) }));
      toast('success', t('detail.sent'));
    } catch (e) {
      failed(e);
    } finally {
      setBusy(null);
    }
  }

  async function reject() {
    const r = reason.trim();
    if (r.length < REASON.min || r.length > REASON.max) return setReasonError(t('detail.errors.reason'));
    if (busy) return;
    setBusy('reject');
    try {
      show(await panelFetch<AdminOccasion>('admin', `/api/admin/occasions/${id}/reject`, { method: 'POST', body: JSON.stringify({ reason: r }) }));
      setRejecting(false);
      setReason('');
      toast('success', t('detail.rejected'));
    } catch (e) {
      failed(e);
    } finally {
      setBusy(null);
    }
  }

  const title = typeof o === 'object' ? t('detail.title', { number: `\u2066${o.number}\u2069` } /* LTR isolate inside RTL */) : t('detail.breadcrumb');
  return (
    <>
      <PageHeader breadcrumb={t('detail.breadcrumb')} title={title} />
      {o === 'loading' ? (
        <Skeleton className="h-[360px] w-full" />
      ) : o === 'denied' ? (
        <StateCard kind="denied" title={ts('denied.title')} body={ts('denied.body')} action={<BackButton label={ts('denied.action')} panel="admin" />} />
      ) : o === 'soon' ? (
        <StateCard kind="soon" title={ts('soon.title')} body={ts('soon.body')} />
      ) : o === 'disabled' ? (
        <StateCard kind="soon" title={t('disabled.title')} body={t('disabled.body')} action={<BackButton label={ts('denied.action')} panel="admin" />} />
      ) : o === 'missing' ? (
        <StateCard kind="search" title={ts('notFound.title')} body={ts('notFound.body')} action={<BackButton label={ts('denied.action')} panel="admin" />} />
      ) : o === 'error' ? (
        <StateCard kind="error" title={ts('error.title')} body={ts('error.body')} action={<Button onClick={() => void load()}>{ts('error.action')}</Button>} />
      ) : (
        body(o)
      )}
      <ConfirmDialog wide destructive open={rejecting} onOpenChange={(v) => !busy && setRejecting(v)} title={t('reject.title', { number: typeof o === 'object' ? `\u2066${o.number}\u2069` : '' })} body={t('reject.body')} confirmLabel={t('reject.confirm')} cancelLabel={t('reject.cancel')}
        loading={busy === 'reject'} onConfirm={() => void reject()}>
        <FormField label={t('reject.reason')} error={reasonError}>
          {({ id: fid, describedBy, invalid }) => (
            <textarea id={fid} rows={3} maxLength={REASON.max} aria-describedby={describedBy} aria-invalid={invalid || undefined} value={reason}
              onChange={(e) => { setReason(e.target.value); setReasonError(undefined); }} className={cn(fieldClass(invalid), 'h-auto py-s12')} />
          )}
        </FormField>
      </ConfirmDialog>
    </>
  );

  // A render helper, not a component: a component declared here would remount (and drop focus) on every keystroke.
  function body(o: AdminOccasion) {
    const can = (a: AdminOccasion['allowedActions'][number]) => o.allowedActions.includes(a);
    const cancelled = o.status === 'cancelled';
    const breakdown = o.breakdown.filter((b) => b.kind !== 'vat');
    const vat = o.breakdown.find((b) => b.kind === 'vat');
    const prepaid = o.prepaidHalalas ?? 0;
    const balance = o.balanceDueHalalas ?? o.balanceHalalas;
    const preview = can('quote') ? (() => {
      const [unit, services, delivery] = (['unit', 'services', 'delivery'] as const).map((k) => halalasOf(draft[k]));
      const own = o.lines.filter((l) => !l.reservedAnimalId);
      const a = o.linkedAnimal;
      const rows = [
        ...own.flatMap((l) => [
          ...(unit == null ? [] : [{ k: `${l.quantity} × ${nameOf(l.name, locale)}`, v: unit * l.quantity }]),
          ...(l.cookExtraHalalas ? [{ k: t('detail.previewCook', { name: nameOf(l.cookDish?.name ?? l.name, locale) }), v: l.cookExtraHalalas }] : []),
        ]),
        // The quote adds the linked animal as its own line at the agreed price (animals.md §4.4).
        ...(a ? [{ k: `1 × ${locale === 'en' ? a.product.nameEn : a.product.nameAr}`, v: a.agreedPriceHalalas }] : []),
        ...(services ? [{ k: t('detail.services'), v: services }] : []),
        ...(delivery != null && (delivery > 0 || o.fulfilment === 'delivery') ? [{ k: t('detail.delivery'), v: delivery }] : []),
      ];
      const total = unit == null || services == null || delivery == null ? null : rows.reduce((n, r) => n + r.v, 0);
      return { rows, total };
    })() : null;
    const field = (k: 'unit' | 'services' | 'delivery', label: string) => (
      <InputField label={label} inputMode="decimal" dir="ltr" className="rtl:text-end" value={draft[k]} error={errors[k]}
        onChange={(e) => { setDraft({ ...draft, [k]: e.target.value }); setErrors(({ [k]: _, ...rest }) => rest); }} />
    );
    return (
      <div className="flex w-full flex-col items-start gap-s24 lg:flex-row">
        <div className="flex w-full min-w-0 flex-col gap-s24">
          {cancelled && (
            <Notice tone="sand" role="status" text={o.cancelReason ? t('detail.cancelled', { by: cancelledBy(o), reason: said(o.cancelReason) }) : t('detail.cancelledNoReason', { by: cancelledBy(o) })} />
          )}
          {!cancelled && o.reviewReason && can('quote') && (
            <Notice tone="warning" role="status" text={t(`detail.reviewReason.${o.reviewReason}`, { count: o.carcasses, note: o.changeRequestNote ?? '' })} />
          )}
          <section aria-labelledby="occ-details" className={box}>
            <div className="flex items-center justify-between gap-s8">
              <h2 id="occ-details" className="text-h2 text-ink">{t('detail.details')}</h2>
              <Badge type={STATUS_BADGE[o.status]}>{t(`statuses.${o.status}`)}</Badge>
            </div>
            <dl className="flex flex-col gap-s12">
              <Kv k={t('detail.customer')} v={<>{o.customer.name ?? '—'} · <bdi dir="ltr">{o.customer.phone ?? '—'}</bdi></>} />
              <Kv k={t('detail.host')} v={o.hostName} />
              <Kv k={t('detail.occasion')} v={o.guestCount ? t('detail.occasionValue', { type: nameOf(o.type.name, locale), guests: o.guestCount }) : nameOf(o.type.name, locale)} />
              <Kv k={t('detail.day')} v={t('detail.dayValue', { day: longDay(o.eventDate, locale), from: hm(o.window.start, locale), to: hm(o.window.end, locale) })} />
              <Kv k={t('detail.fulfilment')} v={t(`fulfilment.${o.fulfilment}`)} />
              {o.city && <Kv k={t('detail.city')} v={nameOf(o.city, locale)} />}
              {o.address && <Kv k={t('detail.address')} v={o.address.label ? `${o.address.label} · ${o.address.text}` : o.address.text} />}
              {o.pickupPoint && <Kv k={t('detail.pickupPoint')} v={[nameOf(o.pickupPoint.name, locale), o.pickupPoint.address && nameOf(o.pickupPoint.address, locale)].filter(Boolean).join(' · ')} />}
              {o.locationNote && <Kv k={t('detail.locationNote')} v={o.locationNote} />}
              {o.notes && <Kv k={t('detail.notes')} v={o.notes} />}
            </dl>
          </section>
          <section aria-labelledby="occ-lines" className={box}>
            <h2 id="occ-lines" className="text-h3 text-ink">{t('detail.lines')}</h2>
            <ul className="flex flex-col gap-s12">
              {o.lines.map((l) => (
                <li key={l.id ?? l.productId} className="flex items-start justify-between gap-s12">
                  <div className="flex min-w-0 flex-col gap-[2px]">
                    <span className="flex flex-wrap items-center gap-s8 text-label-m text-ink">
                      {nameOf(l.name, locale)}
                      {/* The quote adds the linked animal as its own line at its agreed price (animals.md §4.4): not priced here. */}
                      {l.reservedAnimalId && <Badge type="brand">{t('detail.animal.title')}</Badge>}
                    </span>
                    <span className="text-caption text-ink-2">
                      {[l.size.tag && nameOf(l.size.tag, locale), t('detail.lineKg', { kg: Math.round(l.size.approxWeightGrams / 1000) }), l.cutting && nameOf(l.cutting.name, locale), l.packaging && tp(l.packaging)].filter(Boolean).join(' · ')}
                    </span>
                    {l.exclusions.length > 0 && <span className="text-caption text-ink-2">{t('detail.exclusions', { items: l.exclusions.map((x) => nameOf(x.name, locale)).join('، ') })}</span>}
                    {l.cookDish && <span className="text-caption text-ink-2">{t('detail.cookDish', { name: nameOf(l.cookDish.name, locale), price: sar(l.cookDish.extraHalalas, locale) })}</span>}
                    <span className="text-caption text-ink-2">
                      {[t('detail.unitPrice', { price: sar(l.unitPriceHalalas, locale) }), l.estimateUnitPriceHalalas !== l.unitPriceHalalas && t('detail.estimateUnit', { price: sar(l.estimateUnitPriceHalalas, locale) })].filter(Boolean).join(' · ')}
                    </span>
                  </div>
                  <span className="shrink-0 text-body-m text-ink">{t('detail.quantity', { count: l.quantity })}</span>
                </li>
              ))}
            </ul>
          </section>
          {o.linkedAnimal && (
            // The animal reserved at a farm visit (animals.md §4.4): what it already paid comes off the quote.
            <section aria-labelledby="occ-animal" className={box}>
              <h2 id="occ-animal" className="text-h3 text-ink">{t('detail.animal.title')}</h2>
              <dl className="flex flex-col gap-s12">
                <Kv k={t('detail.animal.number')} v={<bdi dir="ltr">{o.linkedAnimal.number}</bdi>} />
                <Kv k={t('detail.animal.tag')} v={<bdi dir="ltr">{o.linkedAnimal.tagNumber}</bdi>} />
                <Kv k={t('detail.animal.product')} v={[o.linkedAnimal.product, o.linkedAnimal.size].map((x) => (locale === 'en' ? x.nameEn : x.nameAr)).join(' · ')} />
                <Kv k={t('detail.animal.price')} v={sar(o.linkedAnimal.agreedPriceHalalas, locale)} />
                <Kv k={t('detail.animal.deposit')} v={sar(o.linkedAnimal.depositHalalas, locale)} />
                {o.linkedAnimal.visitFeeCreditHalalas > 0 && <Kv k={t('detail.animal.credit')} v={sar(o.linkedAnimal.visitFeeCreditHalalas, locale)} />}
                <Kv strong k={t('detail.animal.prepaid')} v={sar(o.linkedAnimal.prepaidHalalas, locale)} />
              </dl>
            </section>
          )}
          {can('quote') ? (
            <section aria-labelledby="occ-pricing" className={box}>
              <h2 id="occ-pricing" className="text-h3 text-ink">{t('detail.pricing')}</h2>
              <p className="text-body-m text-ink-2">{t('detail.pricesHint')}</p>
              {o.linkedAnimal && <Notice tone="info" role="status" text={t('detail.animal.autoLine')} />}
              <div className="grid grid-cols-2 gap-x-s24 gap-y-s16 max-md:grid-cols-1">
                {field('unit', t('detail.carcassUnit'))}
                <div className="flex flex-col gap-s8">
                  <span className="text-label-m text-ink-2">{t('detail.carcasses')}</span>
                  <span className="flex h-11 items-center text-body-m text-ink">{o.carcasses}</span>
                </div>
                {field('services', t('detail.services'))}
                {field('delivery', t('detail.delivery'))}
              </div>
              <FormField label={t('detail.note')} hint={t('detail.noteHint')} error={errors.note}>
                {({ id: fid, describedBy, invalid }) => (
                  <textarea id={fid} rows={3} aria-describedby={describedBy} aria-invalid={invalid || undefined} value={draft.note}
                    onChange={(e) => { setDraft({ ...draft, note: e.target.value }); setErrors(({ note: _, ...rest }) => rest); }} className={cn(fieldClass(invalid), 'h-auto py-s12')} />
                )}
              </FormField>
            </section>
          ) : (
            o.quote && (
              <section aria-labelledby="occ-quote" className={box}>
                <h2 id="occ-quote" className="text-h3 text-ink">{t('detail.quote')}</h2>
                <dl className="flex flex-col gap-s12">
                  <Kv k={t('detail.carcassUnit')} v={o.quote.carcassUnitHalalas != null ? sar(o.quote.carcassUnitHalalas, locale) : t('detail.auto')} />
                  <Kv k={t('detail.services')} v={sar(o.quote.servicesHalalas, locale)} />
                  <Kv k={t('detail.delivery')} v={sar(o.quote.deliveryHalalas, locale)} />
                  {o.quote.note && <Kv k={t('detail.note')} v={o.quote.note} />}
                  <Kv k={t('detail.quotedBy')} v={o.quote.quotedBy?.name ?? t('detail.auto')} />
                  <Kv k={t('detail.quotedAt')} v={at(o.quote.quotedAt)} />
                </dl>
              </section>
            )
          )}
          {/* The request's own events, no money (§6.5): the payments and refunds have their own cards. */}
          <StatusTimeline label={t('detail.timeline')} steps={o.timeline.map((e, i) => {
            const last = i === o.timeline.length - 1;
            return {
              key: `${e.kind}-${i}`,
              label: e.note ? `${t(`detail.events.${e.kind}`)}: ${said(e.note)}` : t(`detail.events.${e.kind}`),
              time: `${at(e.at)} · ${e.actor.name ?? t(`detail.actors.${e.actor.type}`)}`,
              state: last && !['fulfilled', 'scheduled'].includes(o.status) ? 'current' : 'done',
              danger: last && ['cancelled', 'expired'].includes(o.status),
            };
          })} />
        </div>
        <div className="flex w-full flex-col gap-s24 lg:w-[388px] lg:shrink-0">
          <section aria-labelledby="occ-summary" className={box}>
            <h2 id="occ-summary" className="text-h3 text-ink">{t('detail.summary')}</h2>
            {preview ? (
              // While the quote can be sent, the summary is the form's lines summed (P5U3-1); the server prices the real one.
              <dl className="flex flex-col gap-s12">
                {preview.rows.map((r, i) => <Kv key={i} k={r.k} v={sar(r.v, locale)} />)}
                <Kv strong k={t('detail.total')} v={preview.total == null ? '—' : sar(preview.total, locale)} />
                <Kv k={t('detail.estimate')} v={sar(o.estimateHalalas, locale)} />
                {prepaid > 0 && <Kv k={t('detail.prepaid')} v={`−${sar(prepaid, locale)}`} />}
              </dl>
            ) : (
              <dl className="flex flex-col gap-s12">
                {breakdown.map((b, i) => <Kv key={`${b.kind}-${i}`} k={nameOf(b.label, locale)} v={sar(b.amountHalalas, locale)} />)}
                <Kv strong k={t('detail.total')} v={sar(o.totalHalalas, locale)} />
                {/* VAT is inside the total (§4), never added on top. */}
                {vat && <Kv k={nameOf(vat.label, locale)} v={sar(vat.amountHalalas, locale)} />}
                {o.quotedHalalas != null && o.quotedHalalas !== o.estimateHalalas && <Kv k={t('detail.estimate')} v={sar(o.estimateHalalas, locale)} />}
                {o.depositPct != null && o.depositHalalas != null && <Kv k={t('detail.deposit', { percent: o.depositPct })} v={sar(o.depositHalalas, locale)} />}
                {/* A linked animal's deposit and credit come off the deposit first (animals.md §4.4): the API's due amounts. */}
                {prepaid > 0 && o.depositHalalas != null && <Kv k={t('detail.prepaid')} v={`−${sar(prepaid, locale)}`} />}
                {prepaid > 0 && o.depositDueHalalas != null && <Kv strong k={t('detail.depositDue')} v={sar(o.depositDueHalalas, locale)} />}
                {balance != null && balance > 0 && <Kv k={t('detail.balance')} v={sar(balance, locale)} />}
              </dl>
            )}
            {preview && !cancelled && <Notice tone="info" role="status" text={t('detail.previewHint')} />}
            {!preview && o.quotedHalalas == null && !cancelled && <Notice tone="info" role="status" text={t('detail.noQuote')} />}
            {o.quoteExpiresAt && ['quoted', 'accepted', 'expired'].includes(o.status) && <Notice tone={o.status === 'expired' ? 'warning' : 'info'} role="status" text={t('detail.expires', { date: at(o.quoteExpiresAt) })} />}
            {can('quote') && <Button loading={busy === 'quote'} onClick={() => void sendQuote()}>{t('detail.send')}</Button>}
            {can('reject') && <Button variant="dangerOutline" disabled={busy !== null} onClick={() => { setReasonError(undefined); setRejecting(true); }}>{t('detail.reject')}</Button>}
          </section>
          <section aria-labelledby="occ-payment" className={box}>
            <h2 id="occ-payment" className="text-h3 text-ink">{t('detail.payment.title')}</h2>
            <dl className="flex flex-col gap-s12">
              {o.payments.length === 0 && <p className="text-body-m text-ink-2">{t('detail.payment.none')}</p>}
              {o.payments.map((p) => (
                <Kv key={p.part} k={`${t(`detail.payment.parts.${p.part}`)} · ${sar(p.amountHalalas, locale)}`}
                  v={<span className="flex flex-col items-end gap-[2px]">
                    <Badge type={p.status === 'paid' ? 'success' : p.status === 'refunded' || p.status === 'locked' || p.status === 'void' ? 'neutral' : 'warning'}>{t(`detail.payment.status.${p.status}`)}</Badge>
                    {p.paidAt && <span className="text-caption text-ink-2">{at(p.paidAt)}</span>}
                    {p.refundedHalalas > 0 && <span className="text-caption text-ink-2">{t('detail.payment.refunded', { amount: sar(p.refundedHalalas, locale) })}</span>}
                  </span>} />
              ))}
              <Kv strong k={t('detail.payment.paid')} v={sar(o.paidHalalas, locale)} />
              {o.balanceStatus && <Kv k={t('detail.payment.balanceStatus')} v={t(`detail.payment.status.${o.balanceStatus}`)} />}
              {o.balanceDueAt && o.balanceStatus !== 'void' && <Kv k={t('detail.payment.balanceDue')} v={at(o.balanceDueAt)} />}
              {o.balanceMethod && <Kv k={t('detail.payment.balanceMethod')} v={t(`detail.payment.methods.${o.balanceMethod}`)} />}
              <Kv k={t('detail.payment.order')} v={o.orderId ? (
                <RowLink href={`/admin/orders/${o.orderId}`} className="text-label-m text-ember">{t('detail.payment.viewOrder', { number: `\u2066${o.orderNumber ?? ''}\u2069` })}</RowLink>
              ) : t('detail.payment.noOrder')} />
            </dl>
          </section>
          {o.refunds.length > 0 && (
            <section aria-labelledby="occ-refunds" className={box}>
              <h2 id="occ-refunds" className="text-h3 text-ink">{t('detail.refunds.title')}</h2>
              <dl className="flex flex-col gap-s12">
                {o.refunds.map((r) => (
                  <Kv key={r.id} k={`${sar(r.amountHalalas, locale)} · ${t(`detail.refunds.destination.${r.destination}`)}`}
                    v={<span className="flex flex-col items-end gap-[2px]">
                      <Badge type={r.status === 'succeeded' ? 'success' : r.status === 'failed' ? 'danger' : 'warning'}>{t(`detail.refunds.status.${r.status}`)}</Badge>
                      <span className="text-caption text-ink-2">{at(r.createdAt)}</span>
                    </span>} />
                ))}
              </dl>
            </section>
          )}
        </div>
      </div>
    );
  }
}

/** Who ended the request: an admin either rejected it (a `rejected` event) or cancelled its order (QA P-7); both answer `cancelledBy: admin`. */
const cancelledBy = (o: { cancelledBy?: string | null; timeline: { kind: string }[] }) =>
  o.timeline.some((e) => e.kind === 'rejected') ? 'rejected' : (o.cancelledBy ?? 'system');
