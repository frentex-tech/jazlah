'use client';

import { useLocale, useTranslations } from 'next-intl';
import { FormField } from '@/components/ui/form-field';
import { Select } from '@/components/ui/select';
import { hm } from './format';
import type { DayOption } from './types';

/** «الفترة» of the reschedule dialogs: an Eid al-Adha day's slots as the API offers them (#131), a full one disabled. */
export function SlotField({ slots, value, onChange }: { slots: NonNullable<DayOption['slots']>; value: string; onChange: (id: string) => void }) {
  const t = useTranslations('orderDetail.rescheduleDialog');
  const locale = useLocale();
  return (
    <FormField label={t('slot')}>
      {({ id }) => (
        <Select id={id} field value={value} onChange={(e) => onChange(e.target.value)} className="w-full">
          <option value="" disabled>{t('pickSlot')}</option>
          {slots.map((s) => (
            <option key={s.id} value={s.id} disabled={!s.isAvailable}>
              {t('slotOption', { start: hm(s.start, locale), end: hm(s.end, locale), remaining: s.remaining })}
              {s.isAvailable ? '' : ` (${t('reasons.FULL')})`}
            </option>
          ))}
        </Select>
      )}
    </FormField>
  );
}
