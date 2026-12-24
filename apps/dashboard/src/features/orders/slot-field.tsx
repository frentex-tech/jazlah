'use client';

import { useLocale, useTranslations } from 'next-intl';
import { FormField } from '@/components/ui/form-field';
import { Select } from '@/components/ui/select';
import { hm } from './format';
import type { DayOption } from './types';

/** «الفترة» of the reschedule dialogs: an Eid al-Adha day's slots as the API offers them (#131), a full one disabled. */
/** `current`: the order's own slot on its own day, not a move (RESCHEDULE_SAME_DAY). `error`: said on the field, the select marked invalid. */
export function SlotField({ slots, value, onChange, current, error }: { slots: NonNullable<DayOption['slots']>; value: string; onChange: (id: string) => void; current?: string; error?: string }) {
  const t = useTranslations('orderDetail.rescheduleDialog');
  const locale = useLocale();
  return (
    <FormField label={t('slot')} error={error}>
      {({ id, describedBy, invalid }) => (
        <Select id={id} field invalid={invalid} aria-describedby={describedBy} value={value} onChange={(e) => onChange(e.target.value)} className="w-full">
          <option value="" disabled>{t('pickSlot')}</option>
          {slots.map((s) => (
            <option key={s.id} value={s.id} disabled={!s.isAvailable || s.id === current}>
              {t('slotOption', { start: hm(s.start, locale), end: hm(s.end, locale), remaining: s.remaining })}
              {s.id === current ? ` (${t('current')})` : s.isAvailable ? '' : ` (${t('reasons.FULL')})`}
            </option>
          ))}
        </Select>
      )}
    </FormField>
  );
}
