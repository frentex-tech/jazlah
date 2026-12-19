import type { LocalizedText } from '@common/i18n/localized-text.type';

/** The names to show for the snapshot fields audit entries record; a field not listed shows its key. */
export const AUDIT_FIELD_LABELS: Readonly<Record<string, LocalizedText>> = {
  name: { ar: 'الاسم', en: 'Name' },
  nameAr: { ar: 'الاسم بالعربي', en: 'Arabic name' },
  nameEn: { ar: 'الاسم بالإنجليزي', en: 'English name' },
  permissions: { ar: 'الصلاحيات', en: 'Areas' },
  role: { ar: 'الدور', en: 'Role' },
  isActive: { ar: 'نشط', en: 'Active' },
};
