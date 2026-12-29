'use client';

import { notFound } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BackButton } from '@/components/shell/back-button';
import { PageHeader } from '@/components/shell/page-header';
import { Button, buttonVariants } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { FileUpload, type UploadTicket } from '@/components/ui/file-upload';
import { InputField } from '@/components/ui/form-field';
import { FormSection } from '@/components/ui/form-section';
import { Notice } from '@/components/ui/notice';
import { Skeleton } from '@/components/ui/skeleton';
import { StateCard } from '@/components/ui/state-card';
import { toast } from '@/components/ui/toast';
import { fieldErrors } from '@/features/catalog/client';
import { Kv } from '@/features/feed/kv';
import { Link, useRouter } from '@/i18n/navigation';
import { longDay } from '@/lib/calendar';
import { slotTime } from '@/lib/date';
import { ApiError, failedState, NOT_IMPLEMENTED, panelFetch } from '@/lib/panel-fetch';
import { Card, PhoneLink, VISITS_NOT_ENABLED, VISITS_URL } from './parts';
import { animalBody, type AnimalField, type AnimalForm } from './schema';
import type { AnimalProduct, VendorAnimal, VisitBooking } from './types';

type Loaded = { booking: VisitBooking; products: AnimalProduct[] };
type Errors = Partial<Record<AnimalField | 'photo', string>>;
const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const PHOTO_MAX = 5 * 1024 * 1024;
/** The API's body fields → the form's (animals.md §4.1). */
const FIELD: Record<string, AnimalField | 'photo'> = { productId: 'product', sizeId: 'product', tagNumber: 'tag', weightKg: 'weight', ageMonths: 'age', agreedPriceHalalas: 'price', depositHalalas: 'deposit', photoMediaId: 'photo' };

/**
 * «تسجيل حيوان» (131:79063) laid out as the frame: the photo card, then «بيانات الحيوان» with the product chips and the
 * fields two by two. Manager-approved changes: it opens from the booking, with its customer read only on top, and has one
 * primary «تسجيل الحيوان» (no draft/publish: the animal is the booking customer's, not a listing).
 */
export function RegisterAnimal({ bookingId }: { bookingId: string }) {
  const t = useTranslations('visits.animal');
  const tv = useTranslations('visits');
  const ts = useTranslations('state');
  const locale = useLocale();
  const router = useRouter();
  const [data, setData] = useState<Loaded | 'loading' | 'error' | 'denied' | 'soon' | 'off' | 'missing'>('loading');
  const [f, setF] = useState<AnimalForm>({ productId: '', sizeId: '', tag: '', weight: '', age: '', price: '', deposit: '' });
  const [errors, setErrors] = useState<Errors>({});
  const [photo, setPhoto] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const sending = useRef(false);
  const picked = useRef<string | null>(null);

  const load = useCallback(async () => {
    setData('loading');
    try {
      // Both start together; the booking's answer decides the state first (not found beats not enabled).
      const products = panelFetch<{ items: AnimalProduct[] }>('vendor', '/api/vendor/animals/products');
      products.catch(() => {});
      const booking = await panelFetch<VisitBooking>('vendor', `/api/vendor/visits/${bookingId}`);
      setData({ booking, products: (await products).items });
    } catch (e) {
      const code = e instanceof ApiError ? e.code : '';
      setData(code === 'NOT_FOUND' ? 'missing' : code === VISITS_NOT_ENABLED ? 'off' : failedState(e));
    }
  }, [bookingId]);
  useEffect(() => void load(), [load]);
  useEffect(() => () => void (photo && URL.revokeObjectURL(photo)), [photo]);

  if (data === 'missing') notFound();
  const ready = typeof data === 'object' && data.products.length > 0;
  const allowed = typeof data === 'object' && (data.booking.status === 'checked_in' || data.booking.status === 'completed');
  const set = (k: keyof AnimalForm, v: string, field: AnimalField) => {
    setF((was) => ({ ...was, [k]: v }));
    setErrors(({ [field]: _, ...rest }) => rest);
  };

  async function submit() {
    if (sending.current) return;
    const out = animalBody(f);
    if ('errors' in out) {
      setErrors(Object.fromEntries(out.errors.map((k) => [k, t(`errors.${k}`)])));
      return toast('error', t('invalid'));
    }
    sending.current = true;
    setBusy(true);
    try {
      await panelFetch<VendorAnimal>('vendor', `/api/vendor/visits/${bookingId}/animals`, { method: 'POST', body: JSON.stringify(out.body) });
      toast('success', t('saved', { tag: out.body.tagNumber }));
      router.push(`${VISITS_URL}/${bookingId}`);
    } catch (e) {
      sending.current = false;
      const code = e instanceof ApiError ? e.code : '';
      const fields = fieldErrors(e);
      if (code === 'ANIMAL_TAG_TAKEN') setErrors({ tag: t('errors.tagTaken') });
      else if (code === 'ANIMAL_DEPOSIT_TOO_HIGH') setErrors({ deposit: t('errors.deposit') });
      else if (fields) setErrors(Object.fromEntries(Object.keys(fields).flatMap((k) => (FIELD[k] ? [[FIELD[k], FIELD[k] === 'photo' ? t('photoFailed') : t(`errors.${FIELD[k] as AnimalField}`)]] : []))));
      else toast('error', code === NOT_IMPLEMENTED ? ts('soon.toast') : (e instanceof ApiError && e.serverMessage) || tv('failed'));
    } finally {
      setBusy(false);
    }
  }

  const header = (
    <PageHeader
      breadcrumb={t('breadcrumb')}
      title={t('title')}
      actions={<Button loading={busy} disabled={!ready || !allowed} onClick={() => void submit()}>{t('submit')}</Button>}
    />
  );
  if (typeof data !== 'object') {
    return (
      <>
        {header}
        {data === 'loading' && (
          <div role="status" aria-label={ts('loading')} className="flex w-full max-w-[1100px] flex-col gap-s24">
            <Skeleton className="h-[160px]" />
            <Skeleton className="h-[200px]" />
            <Skeleton className="h-[320px]" />
          </div>
        )}
        {data === 'error' && <StateCard kind="error" title={ts('error.title')} body={ts('error.body')} action={<Button onClick={() => void load()}>{ts('error.action')}</Button>} />}
        {data === 'denied' && <StateCard kind="denied" title={ts('denied.title')} body={ts('denied.body')} action={<BackButton label={ts('denied.action')} panel="vendor" />} />}
        {data === 'off' && <StateCard kind="denied" title={tv('off.title')} body={tv('off.body')} action={<Link href={`${VISITS_URL}/settings`} className={buttonVariants({ variant: 'secondary' })}>{tv('off.action')}</Link>} />}
        {data === 'soon' && <StateCard kind="soon" title={ts('soon.title')} body={ts('soon.body')} />}
      </>
    );
  }

  const { booking: b, products } = data;
  const product = products.find((p) => p.id === f.productId);
  const nameOf = (x: { nameAr: string; nameEn: string }) => (locale === 'en' ? x.nameEn : x.nameAr);
  const field = (k: 'tag' | 'weight' | 'age' | 'price' | 'deposit', hint?: string) => (
    <InputField
      label={t(k)}
      hint={hint}
      error={errors[k]}
      placeholder={t('placeholder')}
      inputMode={k === 'tag' ? 'text' : k === 'age' ? 'numeric' : 'decimal'}
      maxLength={k === 'tag' ? 32 : 12}
      dir={k === 'tag' ? 'auto' : undefined}
      value={f[k]}
      onChange={(e) => set(k, e.target.value, k)}
    />
  );

  return (
    <>
      {header}
      {!allowed && <Notice text={t('notAllowed')} className="max-w-[1100px]" />}
      <Card title={t('customerTitle')} className="max-w-[1100px]">
        <p className="text-body-m text-ink-2">{t('customerBody')}</p>
        <dl className="grid grid-cols-2 gap-x-s32 gap-y-s12 max-md:grid-cols-1">
          <Kv k={tv('detail.name')} v={b.customer.name ?? tv('customer')} />
          <Kv k={tv('detail.phone')} v={<PhoneLink phone={b.customer.phone} />} />
          <Kv k={t('visit')} v={`${longDay(b.date, locale)} · ${slotTime(b.start, locale)}`} />
          <Kv k={tv('detail.visitors')} v={tv('week.visitors', { n: b.visitors })} />
        </dl>
      </Card>
      {products.length === 0 ? (
        <StateCard kind="search" title={t('noProducts.title')} body={t('noProducts.body')} action={<Link href="/vendor/products" className={buttonVariants({ variant: 'secondary' })}>{t('noProducts.action')}</Link>} />
      ) : (
        <>
          <Card title={t('photos')} className="max-w-[1100px]">
            {/* eslint-disable-next-line @next/next/no-img-element -- a local blob preview of the picked file */}
            {photo && <img src={photo} alt="" className="size-[110px] rounded-sm object-cover" />}
            <FileUpload
              label={t('photoLabel')}
              accept={PHOTO_TYPES.join(',')}
              error={errors.photo}
              requestTicket={(file) => {
                if (!PHOTO_TYPES.includes(file.type) || file.size > PHOTO_MAX) {
                  setErrors((was) => ({ ...was, photo: t('photoTooBig') }));
                  return Promise.reject(new Error('photo'));
                }
                setErrors(({ photo: _, ...rest }) => rest);
                picked.current = URL.createObjectURL(file);
                return panelFetch<UploadTicket>('vendor', '/api/vendor/media/uploads', { method: 'POST', body: JSON.stringify({ purpose: 'visits.animal-photo', contentType: file.type, fileName: file.name.slice(0, 255) }) });
              }}
              confirm={(id) => panelFetch('vendor', `/api/vendor/media/${id}/confirm`, { method: 'POST' }).then(() => {})}
              onUploaded={(id) => {
                setF((was) => ({ ...was, photoMediaId: id }));
                setPhoto(picked.current);
              }}
              onRemove={() => {
                setF(({ photoMediaId: _, ...rest }) => rest);
                setPhoto(null);
              }}
            />
          </Card>
          <FormSection title={t('details')} body={t('detailsBody')} invalid={Object.keys(errors).some((k) => k !== 'photo')}>
            <div className="flex flex-col gap-s8">
              <span id="animal-product" className="text-label-m text-ink-2">{t('product')}</span>
              <div role="radiogroup" aria-labelledby="animal-product" aria-invalid={!!errors.product || undefined} className="flex flex-wrap gap-s8">
                {products.map((p) => (
                  <Chip key={p.id} role="radio" aria-checked={f.productId === p.id} selected={f.productId === p.id} onClick={() => {
                    set('productId', p.id, 'product');
                    setF((was) => ({ ...was, sizeId: p.sizes.length === 1 ? p.sizes[0]!.id : '' }));
                  }}>
                    {nameOf(p)}
                  </Chip>
                ))}
              </div>
              {product && (
                <>
                  <span id="animal-size" className="text-label-m text-ink-2">{t('size')}</span>
                  <div role="radiogroup" aria-labelledby="animal-size" className="flex flex-wrap gap-s8">
                    {product.sizes.map((s) => (
                      <Chip key={s.id} role="radio" aria-checked={f.sizeId === s.id} selected={f.sizeId === s.id} onClick={() => set('sizeId', s.id, 'product')}>
                        {nameOf(s)}
                      </Chip>
                    ))}
                  </div>
                </>
              )}
              {errors.product && <p role="alert" className="text-body-m text-danger">{errors.product}</p>}
            </div>
            <div className="grid grid-cols-2 gap-s16 max-md:grid-cols-1">
              {field('tag')}
              {field('weight')}
              {field('age')}
              {field('price', t('priceHint'))}
              {field('deposit', t('depositHint'))}
            </div>
          </FormSection>
        </>
      )}
    </>
  );
}
