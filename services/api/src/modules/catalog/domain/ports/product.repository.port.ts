import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import type { AdminCookOption } from '../admin-cook-option.type';
import type { CookOptionInput } from '../cook-option-input.type';
import type { NewProduct } from '../new-product.type';
import type { ProductContent } from '../product-content.type';
import type { ProductDetails } from '../product-details.type';
import type { ProductFulfilment } from '../product-fulfilment.type';
import type { ProductListFilter } from '../product-list-filter.type';
import type { ProductPriceChanges } from '../product-price-changes.type';
import type { ProductStatus } from '../product-status.type';
import type { ProductSummary } from '../product-summary.type';
import type { ProductTransition } from '../product-transition.type';
import type { PublicProductFilter } from '../public-product-filter.type';
import type { SizeAvailabilityChange } from '../size-availability-change.type';

/** Injection token of the ProductRepository. */
export const PRODUCT_REPOSITORY = Symbol('PRODUCT_REPOSITORY');

/**
 * Where products and their options are kept. A vendor-side caller passes the vendor id
 * from the access token, never one from the request: another vendor's product is simply
 * not found. Writes touching several tables run inside the caller's transaction, after
 * lockForWrite on the product.
 */
export interface ProductRepository {
  storeCounts(vendorId: string): Promise<{ total: number; published: number }>;
  /**
   * Locks the product row until the caller's transaction ends (`SELECT … FOR UPDATE`):
   * a second writer to the same product waits here for the first to commit. The first
   * call of every write to a product or its children, inside its transaction (outside
   * one the lock would end at once); read the product after it. False when the product
   * does not exist, or is not this vendor's (`vendorId` null: any vendor's).
   */
  lockForWrite(id: string, vendorId: string | null): Promise<boolean>;

  /**
   * Creates a draft with its content, and its lowest price from the stored sizes, in the
   * caller's transaction.
   */
  create(product: NewProduct): Promise<ProductDetails>;

  /** The product, of this vendor only, or of any vendor when `vendorId` is null. */
  findDetails(
    id: string,
    vendorId: string | null,
  ): Promise<ProductDetails | null>;

  /**
   * In the filter's order (ProductListFilter). In `category` order the cursor is read
   * with its product's category as stored now; a cursor of no product ends the list.
   */
  list(
    filter: ProductListFilter,
    page: PageRequest,
  ): Promise<Page<ProductSummary>>;

  /**
   * Replaces the content, in the caller's transaction: names, category, images and
   * exclusions as given; sizes matched by id (kept, added, the others deleted), cuttings
   * by cutting style and packagings by packaging. **A kept size, cutting or packaging
   * keeps its stored price** (the content's is ignored): prices change only at creation
   * and through setPrices. Then the lowest price is worked out again from the stored
   * sizes.
   */
  saveContent(id: string, content: ProductContent): Promise<ProductDetails>;

  /** Moves the product if it is still `from` (conditional update); false otherwise. */
  transition(
    id: string,
    from: ProductStatus,
    transition: ProductTransition,
  ): Promise<boolean>;

  setAvailability(
    id: string,
    isAvailable: boolean,
    sizes: readonly SizeAvailabilityChange[],
  ): Promise<void>;

  setFulfilment(id: string, fulfilment: ProductFulfilment): Promise<void>;

  /**
   * Sets the given prices, then the lowest price worked out again from the stored
   * sizes, in the caller's transaction; returns the product as saved.
   */
  setPrices(id: string, changes: ProductPriceChanges): Promise<ProductDetails>;

  /**
   * The public list (FR-CAT-03): published, available products of active vendors in
   * active categories, newest first, in one query served by an index (status and
   * availability as index conditions). No Adha product while Adha booking is closed
   * (AdhaBooking, #131).
   */
  listPublic(
    filter: PublicProductFilter,
    page: PageRequest,
  ): Promise<Page<ProductSummary>>;

  /**
   * The product if the public may see its page: published, of an active vendor, in an
   * active category, available or not (the page shows it out of stock, where listPublic
   * leaves it out); null otherwise, and for an Adha product while Adha booking is closed
   * (#131). Cooking as `offeredCooking` decides with the
   * `kitchens` flag and the cookable dishes (KIT-API-1).
   */
  findPublic(id: string): Promise<ProductDetails | null>;

  /** Every cook option of the product (KIT-API-1), active dish or not, by dish name. */
  findCookOptions(id: string): Promise<AdminCookOption[]>;

  /** Replaces the product's cook options, in the caller's transaction, after lockForWrite. */
  replaceCookOptions(
    id: string,
    options: readonly CookOptionInput[],
  ): Promise<void>;

  /** The products with these ids, whatever their status, vendor or category; unknown ids are left out. */
  findSummaries(ids: readonly string[]): Promise<ProductSummary[]>;
}
