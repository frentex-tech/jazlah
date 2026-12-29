import type { LocalizedText } from '@common/i18n/localized-text.type';

/** The vendor (farm) an animal belongs to, as its views show it. */
export type ReservedAnimalVendor = Readonly<{
  id: string;
  name: LocalizedText;
  /** Jazlah's own store: only its animals can link to an occasion (D7). */
  isPlatform: boolean;
}>;
