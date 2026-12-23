/** Each season day by its offset from Eid day (contract §2.1): its Hijri day and its name. */
export const ADHA_DAY_LABELS = [
  { hijriDay: 10, label: { ar: 'يوم العيد', en: 'Eid day' } },
  {
    hijriDay: 11,
    label: { ar: 'أول أيام التشريق', en: '1st day of Tashreeq' },
  },
  {
    hijriDay: 12,
    label: { ar: 'ثاني أيام التشريق', en: '2nd day of Tashreeq' },
  },
  {
    hijriDay: 13,
    label: { ar: 'ثالث أيام التشريق', en: '3rd day of Tashreeq' },
  },
] as const;
