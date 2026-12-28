'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Chip } from '@/components/ui/chip';
import { InputField } from '@/components/ui/form-field';
import { FormSection } from '@/components/ui/form-section';

type Fields = { productId: string; tag: string; weight: string; age: string; price: string; deposit: string };

/**
 * «تسجيل حيوان» (131:79063) laid out as the frame: the photo card, then «بيانات الحيوان» with the product chips and the
 * fields two by two. The animal is the booking's customer's (§3), so draft/publish are dropped (not-built-yet.md).
 */
export function RegisterAnimal({ products, photo }: { products: { id: string; name: string }[]; photo: React.ReactNode }) {
  const t = useTranslations('visits.animal');
  const [f, setF] = useState<Fields>({ productId: '', tag: '', weight: '', age: '', price: '', deposit: '' });
  const field = (k: keyof Fields, label: string, hint?: string) => (
    <InputField label={label} hint={hint} placeholder={t('placeholder')} inputMode={k === 'tag' ? 'text' : 'numeric'} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} />
  );

  return (
    <>
      <section aria-labelledby="animal-photos" className="flex w-full max-w-[1100px] flex-col gap-s16 rounded-md border border-line bg-paper p-s24 max-md:p-s16">
        <h2 id="animal-photos" className="text-h3 text-ink">{t('photos')}</h2>
        {photo}
      </section>
      <FormSection title={t('details')} body={t('detailsBody')}>
        <div role="radiogroup" aria-label={t('details')} className="flex flex-wrap gap-s8">
          {products.map((p) => (
            <Chip key={p.id} role="radio" aria-checked={f.productId === p.id} selected={f.productId === p.id} onClick={() => setF({ ...f, productId: p.id })}>
              {p.name}
            </Chip>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-s16 max-md:grid-cols-1">
          {field('tag', t('tag'))}
          {field('weight', t('weight'))}
          {field('age', t('age'))}
          {field('price', t('price'), t('priceHint'))}
          {field('deposit', t('deposit'))}
        </div>
      </FormSection>
    </>
  );
}
