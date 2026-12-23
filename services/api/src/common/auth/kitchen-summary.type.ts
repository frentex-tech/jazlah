import type { LocalizedText } from '../i18n/localized-text.type';

/** A kitchen as the kitchen dashboard's `me` names it (KIT-API-1). */
export type KitchenSummary = Readonly<{
  id: string;
  name: LocalizedText;
  status: 'active' | 'paused';
}>;
