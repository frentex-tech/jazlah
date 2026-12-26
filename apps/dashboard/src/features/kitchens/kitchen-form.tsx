'use client';

import { notFound } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useState } from 'react';
import { BackButton } from '@/components/shell/back-button';
import { PageHeader } from '@/components/shell/page-header';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { InputField } from '@/components/ui/form-field';
import { FormSection } from '@/components/ui/form-section';
import { PhoneInput } from '@/components/ui/phone-input';
import { Skeleton } from '@/components/ui/skeleton';
import { StateCard } from '@/components/ui/state-card';
import { Switch } from '@/components/ui/switch';
import { toast } from '@/components/ui/toast';
import { fieldErrors, loadAll } from '@/features/catalog/client';
import type { CoverageZone } from '@/features/coverage/types';
import { nameOf } from '@/features/orders/format';
import { Link, useRouter } from '@/i18n/navigation';
import { panelFetch, PERMISSION_DENIED } from '@/lib/panel-fetch';
import { codeOf, detailField, failedOf } from './client';
import type { Schemas } from '@/api/client';
import { KitchenUsers } from './kitchen-users';
import { STATE_BADGE } from './kitchens-list';
import { byField, emptyKitchen, KITCHEN, kitchenBody, kitchenDraft, KitchenSchema, kitchenState, zodErrors, type Dish, type FieldErrors, type Kitchen, type KitchenDraft } from './schema';

const LIST = '/admin/kitchens';
const BASE = '/api/admin/kitchens';
const grid = 'grid grid-cols-2 max-md:grid-cols-1 gap-x-s24 gap-y-s20';
type Option = { id: string; name: Schemas['LocalizedTextResponseDto'] };
/** The form field each draft key edits (the API's error paths). */
const FIELD: Record<keyof KitchenDraft, string> = {
  nameAr: 'name.ar', nameEn: 'name.en', city: 'city', address: 'address', lat: 'location', lng: 'location', phone: 'phone',
  zoneIds: 'zoneIds', dishIds: 'dishIds', dailyCapacity: 'dailyCapacity', status: 'status',
};

/**
 * KIT-DSH-1: a new kitchen, or one kitchen with its users (contract §5.2, §5.3). No Figma frame: built from the DS,
 * mirroring the coupon form (CRT-DSH-1, `features/coupons/coupon-form.tsx`): hugging FormSections, a 2×342 grid, the
 * save bar at the end. Zones come from the coverage zones, dishes from the active dishes; a save shows its answer.
 */
export function KitchenForm({ id }: { id?: string }) {
  const t = useTranslations('kitchens.form');
  const tk = useTranslations('kitchens');
  const ts = useTranslations('state');
  const locale = useLocale();
  const router = useRouter();
  const [state, setState] = useState<{ kitchen: Kitchen | null } | 'loading' | 'error' | 'denied' | 'soon' | 'off' | 'missing'>('loading');
  const [draft, setDraft] = useState<KitchenDraft>(emptyKitchen);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);
  const [zones, setZones] = useState<Option[] | 'loading' | 'failed'>('loading');
  const [dishes, setDishes] = useState<Option[] | 'loading' | 'failed'>('loading');

  const load = useCallback(async () => {
    setState('loading');
    try {
      const kitchen = id ? await panelFetch<Kitchen>('admin', `${BASE}/${id}`) : null;
      setState({ kitchen });
      setDraft(kitchen ? kitchenDraft(kitchen) : emptyKitchen());
      setErrors({});
    } catch (e) {
      setState(codeOf(e) === 'NOT_FOUND' ? 'missing' : failedOf(e));
    }
  }, [id]);
  useEffect(() => void load(), [load]);
  const loadOptions = useCallback(() => {
    panelFetch<CoverageZone[]>('admin', '/api/coverage/zones').then((z) => setZones(z.map(({ id, name }) => ({ id, name }))), () => setZones('failed'));
    loadAll<Dish>('admin', '/api/admin/dishes?isActive=true').then(setDishes, () => setDishes('failed'));
  }, []);
  useEffect(loadOptions, [loadOptions]);

  if (state === 'off') notFound();
  const kitchen = typeof state === 'object' ? state.kitchen : null;
  const back = <Link href={LIST} className={buttonVariants({ variant: 'secondary' })}>{t('missing.action')}</Link>;
  const header = (
    <PageHeader
      breadcrumb={t('breadcrumb')}
      title={kitchen ? nameOf(kitchen.name, locale) : t(id ? 'editTitle' : 'newTitle')}
      actions={kitchen && <Badge type={STATE_BADGE[kitchenState(kitchen)]} size="M" className="self-center">{tk(`statuses.${kitchenState(kitchen)}`)}</Badge>}
    />
  );
  if (typeof state !== 'object') {
    const card = 'h-[360px]';
    return (
      <>
        {header}
        {state === 'error' && <StateCard kind="error" className={card} title={ts('error.title')} body={ts('error.body')} action={<Button onClick={() => void load()}>{ts('error.action')}</Button>} />}
        {state === 'denied' && <StateCard kind="denied" className={card} title={ts('denied.title')} body={ts('denied.body')} action={<BackButton label={ts('denied.action')} panel="admin" />} />}
        {state === 'soon' && <StateCard kind="soon" className={card} title={ts('soon.title')} body={ts('soon.body')} />}
        {state === 'missing' && <StateCard kind="search" className={card} title={t('missing.title')} body={t('missing.body')} action={back} />}
        {state === 'loading' && (
          <div role="status" aria-label={t('loading')} className="flex w-full flex-col gap-s24">
            {[200, 160, 200, 160].map((h, i) => <Skeleton key={i} style={{ height: h }} />)}
          </div>
        )}
      </>
    );
  }

  const d = draft;
  const edit = <K extends keyof KitchenDraft>(k: K, v: KitchenDraft[K]) => {
    setDraft((o) => ({ ...o, [k]: v }));
    setErrors(({ [FIELD[k]]: _, ...rest }) => rest);
  };
  const err = (f: string) => {
    const c = errors[f];
    if (!c) return undefined;
    if (c === 'taken') return t('errors.nameTaken');
    if (c === 'notFound') return t(f === 'zoneIds' ? 'errors.zoneNotFound' : 'errors.dishNotFound');
    const range = (r: readonly [number, number]) => ({ min: r[0], max: r[1] });
    if (f.startsWith('name.')) return t('errors.name', range(KITCHEN.name));
    if (f === 'city') return t('errors.city', range(KITCHEN.city));
    if (f === 'address') return t('errors.address', range(KITCHEN.address));
    if (f === 'dailyCapacity') return t('errors.capacity', range(KITCHEN.capacity));
    if (f === 'location' || f === 'phone') return t(`errors.${f}`);
    return t('errors.invalid');
  };
  const invalid = (...fields: string[]) => fields.some((f) => errors[f]);
  const text = (k: 'nameAr' | 'nameEn' | 'city' | 'address' | 'lat' | 'lng' | 'dailyCapacity', label: string, extra?: React.InputHTMLAttributes<HTMLInputElement> & { hint?: string }) => (
    <InputField label={label} error={k === 'lng' ? undefined : err(FIELD[k])} value={d[k]} onChange={(e) => edit(k, e.target.value)} {...extra} />
  );
  const ltr = { dir: 'ltr', className: 'rtl:text-end' } as const;

  async function save() {
    if (saving) return;
    const parsed = KitchenSchema.safeParse(kitchenBody(d));
    if (!parsed.success) {
      setErrors(byField(zodErrors(parsed.error)));
      return toast('error', t('invalid'));
    }
    setSaving(true);
    try {
      const k = await panelFetch<Kitchen>('admin', kitchen ? `${BASE}/${kitchen.id}` : BASE, { method: kitchen ? 'PATCH' : 'POST', body: JSON.stringify(parsed.data) });
      toast('success', t(kitchen ? 'saved' : 'created', { name: nameOf(k.name, locale) }));
      if (kitchen) {
        setState({ kitchen: k });
        setDraft(kitchenDraft(k));
        setErrors({});
      } else router.push(`${LIST}/${k.id}`);
    } catch (e) {
      const code = codeOf(e);
      const fields = fieldErrors(e);
      const field = detailField(e);
      if (code === 'KITCHEN_NAME_TAKEN') setErrors({ [`name.${field === 'en' ? 'en' : 'ar'}`]: 'taken' });
      else if (code === 'NOT_FOUND' && (field === 'zoneIds' || field === 'dishIds')) setErrors({ [field]: 'notFound' });
      else if (code === 'NOT_FOUND') return setState('missing');
      else if (fields) setErrors(byField(fields));
      else if (code === PERMISSION_DENIED) return setState('denied');
      else if (code === 'FEATURE_DISABLED') return setState('off');
      else return toast('error', code === 'NOT_IMPLEMENTED' ? ts('soon.toast') : t('failed'));
      toast('error', t('invalid'));
    } finally {
      setSaving(false);
    }
  }

  // The chosen ones first (a zone or dish gone inactive keeps its name from the kitchen), then the others.
  const picks = (k: 'zoneIds' | 'dishIds', options: Option[] | 'loading' | 'failed', own: Option[] = []) => {
    const list = typeof options === 'object' ? options : [];
    const known = new Map([...own, ...list].map((o) => [o.id, o.name]));
    return [...d[k].map((id) => [id, known.get(id)] as const), ...list.filter((o) => !d[k].includes(o.id)).map((o) => [o.id, o.name] as const)];
  };
  const chips = (k: 'zoneIds' | 'dishIds', options: Option[] | 'loading' | 'failed', own: Option[] | undefined, none: string, failed: string) => {
    const items = picks(k, options, own);
    return (
      <fieldset className="flex flex-col gap-s8">
        <div className="flex flex-wrap gap-s8">
          {options === 'loading' && !items.length && [1, 2, 3].map((i) => <Skeleton key={i} className="h-11 w-28 rounded-sm" />)}
          {items.map(([v, name]) => (
            <Chip className="min-h-11 max-w-full whitespace-normal" key={v} type="button" selected={d[k].includes(v)} aria-pressed={d[k].includes(v)} onClick={() => edit(k, d[k].includes(v) ? d[k].filter((x) => x !== v) : [...d[k], v])}>
              {name ? nameOf(name, locale) : '—'}
            </Chip>
          ))}
        </div>
        <p className="text-body-m text-muted">{options === 'failed' ? failed : options !== 'loading' && !items.length ? none : t('selected', { count: d[k].length })}</p>
        {err(k) && <p role="alert" className="text-body-m text-danger">{err(k)}</p>}
      </fieldset>
    );
  };

  return (
    <>
      {header}
      <form
        noValidate
        className="flex w-full flex-col gap-s24"
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        {kitchen && (
          <FormSection hug title={t('summary.title')} body={t('summary.body')}>
            <dl className="grid grid-cols-2 gap-s16 tabular-nums md:grid-cols-3">
              {[
                ['load', `${kitchen.todayLoad} / ${tk('dishes', { count: kitchen.dailyCapacity })}`],
                ['supervisor', kitchen.supervisor?.name ?? '—'],
                ['users', String(kitchen.usersCount)],
              ].map(([k, v]) => (
                <div key={k} className="flex flex-col gap-s4 max-md:first:col-span-2">
                  <dt className="text-body-m text-ink-2">{t(`summary.${k}`)}</dt>
                  <dd className="text-h3 text-ink">{v}</dd>
                </div>
              ))}
            </dl>
          </FormSection>
        )}

        <FormSection hug title={t('details.title')} body={t('details.body')} invalid={invalid('name.ar', 'name.en', 'city', 'address')}>
          <div className={grid}>
            {text('nameAr', t('nameAr'), { maxLength: KITCHEN.name[1] })}
            {text('nameEn', t('nameEn'), { maxLength: KITCHEN.name[1], ...ltr })}
            {text('city', t('city'), { maxLength: KITCHEN.city[1] })}
            {text('address', t('address'), { maxLength: KITCHEN.address[1] })}
          </div>
        </FormSection>

        <FormSection hug title={t('location.title')} body={t('location.body')} invalid={invalid('location', 'phone')}>
          <div className={grid}>
            {text('lat', t('lat'), { hint: t('latHint'), inputMode: 'decimal', ...ltr })}
            {text('lng', t('lng'), { hint: t('lngHint'), inputMode: 'decimal', ...ltr })}
            <PhoneInput label={t('phone')} placeholder="5X XXX XXXX" hint={t('phoneHint')} error={err('phone')} value={d.phone} onChange={(v) => edit('phone', v)} />
          </div>
        </FormSection>

        <FormSection hug title={t('zones.title')} body={t('zones.body')} invalid={invalid('zoneIds')}>
          {chips('zoneIds', zones, kitchen?.zones, t('zonesNone'), t('zonesFailed'))}
        </FormSection>

        <FormSection hug title={t('dishesSection.title')} body={t('dishesSection.body')} invalid={invalid('dishIds')}>
          {chips('dishIds', dishes, kitchen?.dishes, t('dishesNone'), t('dishesFailed'))}
        </FormSection>

        <FormSection hug title={t('capacity.title')} body={t('capacity.body')} invalid={invalid('dailyCapacity')}>
          <div className={grid}>{text('dailyCapacity', t('dailyDishes'), { inputMode: 'numeric', ...ltr })}</div>
        </FormSection>

        <FormSection hug title={t('status.title')} body={t('status.body')}>
          <Switch label={t('isActive')} checked={d.status === 'active'} onChange={(v) => edit('status', v ? 'active' : 'paused')} />
        </FormSection>

        <div className="sticky bottom-0 z-10 flex max-w-[1100px] justify-end gap-s12 border-t border-line bg-paper py-s12">
          <Button type="submit" loading={saving}>{t(kitchen ? 'save' : 'create')}</Button>
          <Link href={LIST} className={buttonVariants({ variant: 'secondary' })}>{t('cancel')}</Link>
        </div>
      </form>

      <section className="flex min-w-0 max-w-[1100px] flex-col gap-s12">
        <h2 className="text-h2 text-ink">{t('users.title')}</h2>
        <p className="text-body-m text-ink-2">{t('users.body')}</p>
        {kitchen ? <KitchenUsers kitchenId={kitchen.id} onChanged={() => void refresh(kitchen.id)} /> : <p className="text-body-m text-muted">{t('usersAfterSave')}</p>}
      </section>
    </>
  );

  /** After a user change: the supervisor and users count come from the kitchen, so it is re-read (the draft is kept). */
  async function refresh(kid: string) {
    try {
      const k = await panelFetch<Kitchen>('admin', `${BASE}/${kid}`);
      setState({ kitchen: k });
    } catch {
      // the summary keeps its last answer; the users list already shows the change
    }
  }
}
