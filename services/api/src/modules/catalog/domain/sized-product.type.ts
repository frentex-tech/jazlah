import type { LocalizedText } from '@common/i18n/localized-text.type';
import type { ProductOrderType } from './product-order-type.type';
import type { ProductStatus } from './product-status.type';

/** A product with its sizes, whatever its state (ReadSizedProductsUseCase): what a reserved animal is (VIS-API-2 #167). */
export type SizedProduct = Readonly<{
  id: string;
  vendorId: string;
  status: ProductStatus;
  orderType: ProductOrderType;
  /** Whether the vendor has it switched on (`products.is_available`). */
  isAvailable: boolean;
  /** Whether its category is marked as whole animals (`categories.is_whole_animal`, #1068). */
  isWholeAnimal: boolean;
  name: LocalizedText;
  /** The first image; null while there is none. */
  coverMediaId: string | null;
  /** In display order. */
  sizes: readonly Readonly<{
    id: string;
    approxWeightGrams: number;
    /** Whether the vendor has this size switched on. */
    isAvailable: boolean;
    /** Null when the size has no tag. */
    tag: LocalizedText | null;
  }>[];
}>;
