'use client';

import { useTranslations } from 'next-intl';
import { PageHeader } from '@/components/shell/page-header';
import { Button, buttonVariants } from '@/components/ui/button';
import { InputField } from '@/components/ui/form-field';
import { FormSection } from '@/components/ui/form-section';
import { StateCard } from '@/components/ui/state-card';
import { Switch } from '@/components/ui/switch';
import { Link } from '@/i18n/navigation';

const LIST = '/admin/kitchens';
const grid = 'grid grid-cols-[repeat(2,342px)] max-xl:grid-cols-2 max-md:grid-cols-1 gap-x-s24 gap-y-s20';

/**
 * KIT-DSH-1: a new kitchen, or one kitchen to edit. No Figma frame: built from the DS, mirroring the coupon form
 * (CRT-DSH-1, `features/coupons/coupon-form.tsx`): hugging FormSections, a 2×342 grid, the save bar at the end.
 * Scaffold: the fields are shown disabled and save is off until the kitchens contract is locked.
 */
export function KitchenForm({ id }: { id?: string }) {
  const t = useTranslations('kitchens.form');
  const ts = useTranslations('state.soon');
  // KIT-DSH-1: wire to the kitchens contract (load the kitchen when `id`, its zones, users and dishes; save)
  const soon = <StateCard kind="soon" className="h-[200px]" title={ts('title')} body={ts('body')} />;
  return (
    <>
      <PageHeader breadcrumb={t('breadcrumb')} title={t(id ? 'editTitle' : 'newTitle')} />
      <form noValidate className="flex w-full flex-col gap-s24" onSubmit={(e) => e.preventDefault()}>
        <FormSection hug title={t('details.title')} body={t('details.body')}>
          <div className={grid}>
            <InputField label={t('nameAr')} disabled />
            <InputField label={t('nameEn')} dir="ltr" className="rtl:text-end" disabled />
            <InputField label={t('city')} disabled />
            <InputField label={t('address')} disabled />
          </div>
        </FormSection>
        <FormSection hug title={t('zones.title')} body={t('zones.body')}>{soon}</FormSection>
        <FormSection hug title={t('capacity.title')} body={t('capacity.body')}>
          <div className={grid}>
            <InputField label={t('dailyDishes')} inputMode="numeric" dir="ltr" className="rtl:text-end" disabled />
          </div>
        </FormSection>
        <FormSection hug title={t('users.title')} body={t('users.body')}>{soon}</FormSection>
        <FormSection hug title={t('dishesSection.title')} body={t('dishesSection.body')}>{soon}</FormSection>
        <FormSection hug title={t('status.title')} body={t('status.body')}>
          <Switch label={t('isActive')} checked={false} disabled onChange={() => {}} />
        </FormSection>
        <div className="flex justify-end gap-s12 rounded-md border border-line bg-paper px-s24 py-s16">
          <Button type="submit" disabled>{t(id ? 'save' : 'create')}</Button>
          <Link href={LIST} className={buttonVariants({ variant: 'secondary' })}>{t('cancel')}</Link>
        </div>
      </form>
    </>
  );
}
