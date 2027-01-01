'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState } from 'react';
import { PageHeader } from '@/components/shell/page-header';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { useFormErrors } from '@/components/ui/use-form-errors';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { DateTimeInput, END_OF_DAY } from '@/components/ui/date-picker';
import { FormField, InputField } from '@/components/ui/form-field';
import { FormSection } from '@/components/ui/form-section';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { StateCard } from '@/components/ui/state-card';
import { Switch } from '@/components/ui/switch';
import { toast } from '@/components/ui/toast';
import { fieldErrors } from '@/features/catalog/client';
import { targetsByIds, useTargetSearch } from '@/features/content/parts';
import type { LinkTarget } from '@/features/content/types';
import { Link, useRouter } from '@/i18n/navigation';
import { sar } from '@/lib/money';
import { ApiError, COUPON_CODE_TAKEN, failedState, panelFetch, PERMISSION_DENIED } from '@/lib/panel-fetch';
import { STATUS_BADGE } from './coupons-list';
import { CouponSchema, emptyDraft, errorKey, fromDraft, localOf, toDraft, zodErrors, type Draft, type FieldErrors } from './schema';
import { COUPON_TYPES, type Coupon, type CouponUsage } from './types';

const BASE = '/api/admin/coupons';
const LIST = '/admin/marketing/coupons';
const grid = 'grid grid-cols-2 max-md:grid-cols-1 gap-x-s24 gap-y-s20';
type Options = { vendors: LinkTarget[]; categories: LinkTarget[] };
type Loaded = { coupon: Coupon | null; usage: CouponUsage | null };

/**
 * CRT-DSH-1: a new coupon, or one coupon with its usage, edit and deactivate (no Figma frame; the form sections of the
 * operations settings and product form). POST /v1/admin/coupons, PATCH …/{id}, GET …/{id}/usage.
 */
export function CouponPage({ id }: { id?: string }) {
  const t = useTranslations('coupons');
  const te = useTranslations('coupons.errors');
  const tp = useTranslations('datePicker');
  const locale = useLocale();
  const router = useRouter();
  const [state, setState] = useState<Loaded | 'loading' | 'error' | 'denied' | 'missing'>('loading');
  const [draft, setDraft] = useState<Draft>(() => emptyDraft());
  const { formRef, errors, setErrors, reportErrors } = useFormErrors<FieldErrors>({});
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const load = useCallback(async () => {
    setState('loading');
    try {
      const [coupon, usage] = id ? await Promise.all([panelFetch<Coupon>('admin', `${BASE}/${id}`), panelFetch<CouponUsage>('admin', `${BASE}/${id}/usage`)]) : [null, null];
      setState({ coupon, usage });
      setDraft(coupon ? toDraft(coupon) : emptyDraft());
      setErrors({});
    } catch (e) {
      setState(e instanceof ApiError && e.code === 'NOT_FOUND' ? 'missing' : failedState(e) === 'denied' ? 'denied' : 'error');
    }
  }, [id, setErrors]);
  useEffect(() => void load(), [load]);
  // The multi-selects' options from the marketing permission's link targets (QA G-5): the active stores and categories,
  // searched on the server, and the coupon's own by id whatever their state (a suspended store stays listed while
  // selected); a failure leaves a list empty.
  const [saved, setSaved] = useState<Options>({ vendors: [], categories: [] });
  const [find, setFind] = useState({ vendorIds: '', categoryIds: '' });
  const found = { vendorIds: useTargetSearch('store', find.vendorIds), categoryIds: useTargetSearch('category', find.categoryIds) };
  // Every store and category met so far, so a chosen one keeps its name when a search no longer returns it.
  const known = useRef<Record<string, LinkTarget>>({});
  for (const x of [...found.vendorIds, ...found.categoryIds, ...saved.vendors, ...saved.categories]) known.current[x.id] = x;
  const savedCoupon = typeof state === 'object' ? state.coupon : null;
  useEffect(() => {
    if (!savedCoupon) return;
    if (savedCoupon.vendorIds.length) targetsByIds('store', savedCoupon.vendorIds).then((vendors) => setSaved((o) => ({ ...o, vendors })), () => {});
    if (savedCoupon.categoryIds.length) targetsByIds('category', savedCoupon.categoryIds).then((categories) => setSaved((o) => ({ ...o, categories })), () => {});
  }, [savedCoupon]);

  const coupon = typeof state === 'object' ? state.coupon : null;
  const header = (actions?: React.ReactNode) => <PageHeader breadcrumb={t('formBreadcrumb')} title={coupon?.code ?? t(id ? 'editTitle' : 'newTitle')} actions={actions} />;
  const card = 'h-[360px]';
  const back = <Link href={LIST} className={buttonVariants({ variant: 'secondary' })}>{t('back')}</Link>;

  if (typeof state !== 'object') {
    return (
      <>
        {header()}
        {state === 'error' && <StateCard kind="error" className={card} title={t('formError.title')} body={t('formError.body')} action={<Button onClick={() => void load()}>{t('error.action')}</Button>} />}
        {state === 'denied' && <StateCard kind="denied" className={card} title={t('denied.title')} body={t('denied.body')} action={back} />}
        {state === 'missing' && <StateCard kind="search" className={card} title={t('missing.title')} body={t('missing.body')} action={back} />}
        {state === 'loading' && (
          <div role="status" aria-label={t('loading')} className="flex w-full flex-col gap-s24">
            {[160, 320, 360, 280].map((h) => <Skeleton key={h} style={{ height: h }} />)}
          </div>
        )}
      </>
    );
  }

  const d = draft;
  const err = (k: string) => (errors[k] ? te(errorKey(k, errors[k]!, d.type)) : undefined);
  const invalid = (...keys: string[]) => Object.keys(errors).some((k) => keys.some((p) => k === p || k.startsWith(`${p}.`)));
  // A change clears the field's error; dates clear each other's («end before start» belongs to both).
  const edit = <K extends keyof Draft>(k: K, v: Draft[K]) => {
    setDraft((o) => ({ ...o, [k]: v }));
    setErrors((e) => Object.fromEntries(Object.entries(e).filter(([f]) => f !== k && !f.startsWith(`${k}.`) && !(k.endsWith('sAt') && f.endsWith('sAt')) && !(k === 'type' && f === 'value'))));
  };
  const text = (k: keyof Draft, label: string, hint?: string, extra?: React.InputHTMLAttributes<HTMLInputElement>) => (
    <InputField label={label} hint={hint} error={err(k)} value={d[k] as string} onChange={(e) => edit(k, e.target.value as never)} {...extra} />
  );
  const toggle = (k: 'vendorIds' | 'categoryIds', v: string) => edit(k, d[k].includes(v) ? d[k].filter((x) => x !== v) : [...d[k], v]);
  const name = (n: { ar: string; en: string }) => (locale === 'en' ? n.en : n.ar);

  function failed(e: unknown) {
    const fields = fieldErrors(e);
    if (e instanceof ApiError && e.code === COUPON_CODE_TAKEN) {
      reportErrors({ code: 'taken' });
      toast('error', t('invalid'));
    } else if (fields) {
      reportErrors(fields);
      toast('error', t('invalid'));
    } else if (e instanceof ApiError && e.code === PERMISSION_DENIED) setState('denied');
    else toast('error', t('failed'));
  }

  async function save() {
    const parsed = CouponSchema.safeParse(fromDraft(d));
    if (!parsed.success) {
      reportErrors(zodErrors(parsed.error));
      return toast('error', t('invalid'));
    }
    setSaving(true);
    try {
      // An edit leaves out dates not touched: the form drops seconds, so sending them back would rewrite the stored times.
      const body = { ...parsed.data } as Partial<typeof parsed.data>;
      if (coupon && d.startsAt === localOf(coupon.startsAt)) delete body.startsAt;
      if (coupon && d.endsAt === localOf(coupon.endsAt)) delete body.endsAt;
      const c = await panelFetch<Coupon>('admin', coupon ? `${BASE}/${coupon.id}` : BASE, { method: coupon ? 'PATCH' : 'POST', body: JSON.stringify(body) });
      toast('success', t(coupon ? 'saved' : 'created', { code: c.code }));
      if (coupon) {
        setState((s) => (typeof s === 'object' ? { ...s, coupon: c } : s));
        setDraft(toDraft(c));
        setErrors({});
      } else router.push(`${LIST}/${c.id}`);
    } catch (e) {
      failed(e);
    } finally {
      setSaving(false);
    }
  }

  async function deactivate() {
    if (!coupon) return;
    setSaving(true);
    try {
      const c = await panelFetch<Coupon>('admin', `${BASE}/${coupon.id}`, { method: 'PATCH', body: JSON.stringify({ isActive: false }) });
      setState((s) => (typeof s === 'object' ? { ...s, coupon: c } : s));
      setDraft((o) => ({ ...o, isActive: false }));
      toast('success', t('deactivated', { code: c.code }));
    } catch (e) {
      failed(e);
    } finally {
      setSaving(false);
      setConfirming(false);
    }
  }

  const usage = state.usage;
  // The chosen ones first (inactive or unknown ones stay listed, so they can be removed), then the search's.
  const picks = (k: 'vendorIds' | 'categoryIds') => [
    ...d[k].map((id) => [id, known.current[id] ? name(known.current[id]!.name) : t('form.unavailable')] as const),
    ...found[k].filter((x) => !d[k].includes(x.id)).map((x) => [x.id, name(x.name)] as const),
  ];
  const listError = (k: string) => Object.keys(errors).find((f) => f === k || f.startsWith(`${k}.`));
  return (
    <>
      {header(
        coupon && (
          <>
            <Badge type={STATUS_BADGE[coupon.status]} size="M" className="self-center">{t(`statuses.${coupon.status}`)}</Badge>
            {coupon.isActive && <Button variant="secondary" onClick={() => setConfirming(true)}>{t('deactivate')}</Button>}
          </>
        ),
      )}
      <form ref={formRef}
        noValidate
        className="flex w-full flex-col gap-s24"
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        {coupon && usage && (
          <FormSection hug title={t('usage.title')} body={t('usage.body')}>
            <dl className="grid grid-cols-2 gap-s16 tabular-nums max-sm:[&>div:last-child]:col-span-2 sm:grid-cols-3">
              {[
                ['uses', coupon.usageLimit === null ? t('usageNoLimit', { used: usage.uses }) : t('usageOf', { used: usage.uses, limit: coupon.usageLimit })],
                ['users', String(usage.distinctCustomers)],
                ['discount', sar(usage.totalDiscountHalalas, locale)],
              ].map(([k, v]) => (
                <div key={k} className="flex flex-col gap-s4">
                  <dt className="text-body-m text-ink-2">{t(`usage.${k}`)}</dt>
                  <dd className="text-h2 text-ink">{v}</dd>
                </div>
              ))}
            </dl>
          </FormSection>
        )}

        <FormSection hug title={t('form.discount.title')} body={t('form.discount.body')} invalid={invalid('code', 'type', 'value', 'maxDiscountHalalas')}>
          <div className={grid}>
            {text('code', t('form.code'), t('form.codeHint'), { dir: 'ltr', className: 'uppercase rtl:text-end', maxLength: 32, autoComplete: 'off' })}
            <FormField label={t('form.type')}>
              {({ id: fid }) => (
                <Select id={fid} field value={d.type} onChange={(e) => edit('type', e.target.value as Draft['type'])}>
                  {COUPON_TYPES.map((k) => <option key={k} value={k}>{t(`types.${k}`)}</option>)}
                </Select>
              )}
            </FormField>
            {text('value', t(d.type === 'percent' ? 'form.percent' : 'form.amount'), t(d.type === 'percent' ? 'form.percentHint' : 'form.amountHint'), { inputMode: d.type === 'percent' ? 'numeric' : 'decimal' })}
            {(d.type === 'percent' || errors.maxDiscountHalalas) && text('maxDiscountHalalas', t('form.maxDiscount'), t('form.optionalHint'), { inputMode: 'decimal' })}
          </div>
        </FormSection>

        <FormSection hug title={t('form.conditions.title')} body={t('form.conditions.body')} invalid={invalid('minOrderHalalas', 'vendorIds', 'categoryIds')}>
          <div className={grid}>{text('minOrderHalalas', t('form.minOrder'), t('form.optionalHint'), { inputMode: 'decimal' })}</div>
          {(
            [
              ['vendorIds', t('form.vendors'), t('form.vendorsHint'), picks('vendorIds')],
              ['categoryIds', t('form.categories'), t('form.categoriesHint'), picks('categoryIds')],
            ] as const
          ).map(([k, legend, hint, items]) => (
            <fieldset key={k} className="flex flex-col gap-s8">
              <legend className="mb-s8 text-label-m text-ink-2">{legend}</legend>
              <input
                type="search"
                value={find[k]}
                onChange={(e) => setFind((f) => ({ ...f, [k]: e.target.value }))}
                placeholder={t('form.find')}
                aria-label={t('form.findIn', { list: legend })}
                maxLength={100}
                className="h-10 w-full max-w-[320px] rounded-sm border border-line bg-bg px-s12 text-body-m text-ink outline-none placeholder:text-muted focus:border-2 focus:border-ember focus:px-[11px]"
              />
              <div className="flex flex-wrap gap-s8">
                {items.map(([v, label]) => (
                  <Chip className="min-h-11" key={v} selected={d[k].includes(v)} onClick={() => toggle(k, v)}>{label}</Chip>
                ))}
              </div>
              <p className="text-body-m text-muted">{d[k].length ? t('form.selected', { count: d[k].length }) : hint}</p>
              {listError(k) && <p role="alert" className="text-body-m text-danger">{err(listError(k)!)}</p>}
            </fieldset>
          ))}
          {/* Decision 25: the first-order discount is off for now (not in the contract); shown disabled, never sent. */}
          <div className="flex items-center gap-s12">
            <Switch label={t('form.firstOrderOnly')} checked={false} disabled describedBy="first-order-soon" onChange={() => {}} />
            <span id="first-order-soon">
              <Badge type="neutral" size="M">{t('form.firstOrderOnlySoon')}</Badge>
            </span>
          </div>
        </FormSection>

        <FormSection hug title={t('form.period.title')} body={t('form.period.body')} invalid={invalid('startsAt', 'endsAt', 'usageLimit', 'perUserLimit')}>
          <div className={grid}>
            <FormField label={t('form.startsAt')} hint={t('form.riyadh')} error={err('startsAt')}>
              {({ id, describedBy, invalid }) => <DateTimeInput id={id} aria-describedby={describedBy} invalid={invalid} timeLabel={tp('time', { label: t('form.startsAt') })} value={d.startsAt} onChange={(v) => edit('startsAt', v)} />}
            </FormField>
            <FormField label={t('form.endsAt')} hint={t('form.riyadh')} error={err('endsAt')}>
              {({ id, describedBy, invalid }) => <DateTimeInput id={id} aria-describedby={describedBy} invalid={invalid} timeLabel={tp('time', { label: t('form.endsAt') })} defaultTime={END_OF_DAY} value={d.endsAt} onChange={(v) => edit('endsAt', v)} />}
            </FormField>
            {text('usageLimit', t('form.usageLimit'), t('form.unlimitedHint'), { inputMode: 'numeric' })}
            {text('perUserLimit', t('form.perUserLimit'), t('form.unlimitedHint'), { inputMode: 'numeric' })}
          </div>
        </FormSection>

        <FormSection hug title={t('form.state.title')} body={t('form.state.body')}>
          <Switch label={t('form.isActive')} checked={d.isActive} onChange={(v) => edit('isActive', v)} />
        </FormSection>

        <div className="sticky bottom-0 z-10 flex max-w-[1100px] justify-end gap-s12 border-t border-line bg-paper py-s12">
          <Button type="submit" loading={saving}>{t(coupon ? 'save' : 'create')}</Button>
          <Link href={LIST} className={buttonVariants({ variant: 'secondary' })}>{t('cancel')}</Link>
        </div>
      </form>

      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        destructive
        // The Latin code isolated, so the Arabic question mark stays at the end.
        title={t('confirm.title', { code: `\u2066${coupon?.code ?? ''}\u2069` })}
        body={t('confirm.body')}
        confirmLabel={t('confirm.action')}
        loading={saving}
        onConfirm={() => void deactivate()}
      />
    </>
  );
}
