import type { LocalizedText } from '@common/i18n/localized-text.type';

/** A product's or category's name by id (ReadCatalogNamesUseCase). */
export type CatalogName = Readonly<{
  id: string;
  name: LocalizedText;
  /** A product's vendor; null for a category. */
  vendorId: string | null;
}>;
