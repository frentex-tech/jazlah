import { searchTextOf } from './search-text.fake';
import { Money } from '@common/money/money';
import { keysetPage } from '@common/pagination/keyset-page.fake';
import { toPage } from '@common/pagination/to-page';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import type { NewProduct } from '../new-product.type';
import type { ProductRepository } from '../ports/product.repository.port';
import type { ProductContent } from '../product-content.type';
import type { ProductDetails } from '../product-details.type';
import type { ProductFulfilment } from '../product-fulfilment.type';
import type { ProductListFilter } from '../product-list-filter.type';
import type { ProductPriceChanges } from '../product-price-changes.type';
import type { ProductSize } from '../product-size.type';
import type { ProductStatus } from '../product-status.type';
import type { ProductSummary } from '../product-summary.type';
import type { ProductTransition } from '../product-transition.type';
import type { PublicProductFilter } from '../public-product-filter.type';
import type { SizeAvailabilityChange } from '../size-availability-change.type';
import type { InMemoryProductLocks } from './in-memory-product-locks.fake';
import type { InMemoryReferenceLists } from './in-memory-reference-lists.fake';
import { fakeIds } from './fake-ids.fake';
import { InMemoryDishes } from './in-memory-dishes.fake';
import type { AdminCookOption } from '../admin-cook-option.type';
import type { CookOptionInput } from '../cook-option-input.type';
import type { ProductDish } from '../product-dish.type';

/** A product as the fake keeps it: its row fields and its live content, sizes with ids. */
type StoredProduct = Readonly<{
  id: string;
  vendorId: string;
  status: ProductStatus;
  isAvailable: boolean;
  fulfilment: ProductFulfilment;
  content: ProductContent;
  sizes: readonly ProductSize[];
  minPrice: Money | null;
  rejectionReason: string | null;
  submittedAt: Date | null;
  reviewedAt: Date | null;
  publishedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}>;

/**
 * Products in memory, with names joined from the reference lists fake. `rows` is
 * replaced on every write (fake rollback). `suspendedVendors` stands for the vendors
 * whose status the public queries exclude. As the Prisma repository: a kept size or
 * cutting keeps its stored price, and the lowest price comes from the stored sizes.
 * Every write but `create` needs the product's lock (InMemoryProductLocks).
 */
export class InMemoryProductRepository implements ProductRepository {
  private readonly newId = fakeIds('8004');
  rows: readonly StoredProduct[] = [];
  readonly suspendedVendors = new Set<string>();
  private clock = Date.UTC(2026, 10, 16, 9, 0, 0);

  /** Each product's cook options as set (replaceCookOptions). */
  cookOptions: ReadonlyMap<string, readonly CookOptionInput[]> = new Map();

  constructor(
    private readonly lists: InMemoryReferenceLists,
    private readonly locks: InMemoryProductLocks,
    /** Where dishes are named from; none by default. */
    private readonly dishes: InMemoryDishes = new InMemoryDishes(),
  ) {}

  storeCounts(vendorId: string) {
    const own = this.rows.filter((row) => row.vendorId === vendorId);
    return Promise.resolve({
      total: own.length,
      published: own.filter((row) => this.isVisible(row)).length,
    });
  }
  lockForWrite(id: string, vendorId: string | null): Promise<boolean> {
    const found = this.rows.some(
      (row) =>
        row.id === id && (vendorId === null || row.vendorId === vendorId),
    );
    if (found) {
      this.locks.lock(id);
    }
    return Promise.resolve(found);
  }

  create(product: NewProduct): Promise<ProductDetails> {
    const now = this.nextDate();
    const sizes = this.sizesOf(product.content, []);
    const stored: StoredProduct = {
      id: this.newId(),
      vendorId: product.vendorId,
      status: 'draft',
      isAvailable: true,
      fulfilment: product.fulfilment,
      content: product.content,
      sizes,
      minPrice: this.minPriceOf(sizes),
      rejectionReason: null,
      submittedAt: null,
      reviewedAt: null,
      publishedAt: null,
      createdAt: now,
      updatedAt: now,
    };
    this.rows = [...this.rows, stored];
    return Promise.resolve(this.detailsOf(stored));
  }

  findDetails(
    id: string,
    vendorId: string | null,
  ): Promise<ProductDetails | null> {
    this.locks.noteRead(id);
    const stored = this.rows.find(
      (row) =>
        row.id === id && (vendorId === null || row.vendorId === vendorId),
    );
    return Promise.resolve(
      stored === undefined ? null : this.detailsOf(stored),
    );
  }

  list(
    filter: ProductListFilter,
    page: PageRequest,
  ): Promise<Page<ProductSummary>> {
    const rows = this.rows
      .filter(
        (row) =>
          (filter.vendorId === undefined || row.vendorId === filter.vendorId) &&
          (filter.status === undefined || row.status === filter.status) &&
          (filter.categoryId === undefined ||
            row.content.categoryId === filter.categoryId) &&
          (filter.text === undefined || this.matchesWords(row, filter.text)),
      )
      .map((row) => this.summaryOf(row));
    if (filter.order !== 'category') {
      return Promise.resolve(keysetPage(rows, page));
    }
    // The categories in display order, each one's products newest first.
    const sortOrder = (id: string): number =>
      this.lists.find('categories', id)?.sortOrder ?? 0;
    const newestFirst = (
      list: readonly ProductSummary[],
    ): readonly ProductSummary[] =>
      keysetPage(list, { cursor: null, limit: list.length }).items;
    const sorted = [...new Set(rows.map((row) => row.categoryId))]
      .sort(
        (a, b) => sortOrder(a) - sortOrder(b) || (a < b ? -1 : a > b ? 1 : 0),
      )
      .flatMap((id) =>
        newestFirst(rows.filter((row) => row.categoryId === id)),
      );
    const { cursor } = page;
    const start =
      cursor === null ? 0 : sorted.findIndex((row) => row.id === cursor.id) + 1;
    // A cursor of no product ends the list, as the repository does.
    const rest = cursor !== null && start === 0 ? [] : sorted.slice(start);
    return Promise.resolve(toPage(rest.slice(0, page.limit + 1), page.limit));
  }

  saveContent(id: string, content: ProductContent): Promise<ProductDetails> {
    this.locks.assertLocked(id);
    if (content.orderType === 'cooked') {
      this.cookOptions = new Map(
        [...this.cookOptions].filter(([productId]) => productId !== id),
      );
    }
    const stored = this.get(id);
    const sizes = this.sizesOf(content, stored.sizes);
    const saved: StoredProduct = {
      ...stored,
      content: {
        ...content,
        sizes: content.sizes.map((size, index) => ({
          ...size,
          price: sizes[index]?.price ?? size.price,
        })),
        cuttings: content.cuttings.map((cutting) => ({
          ...cutting,
          extraPrice:
            stored.content.cuttings.find(
              (old) => old.cuttingStyleId === cutting.cuttingStyleId,
            )?.extraPrice ?? cutting.extraPrice,
        })),
        packagings: content.packagings.map((option) => ({
          ...option,
          extraPrice:
            stored.content.packagings.find(
              (old) => old.packaging === option.packaging,
            )?.extraPrice ?? option.extraPrice,
        })),
      },
      sizes,
      minPrice: this.minPriceOf(sizes),
      updatedAt: this.nextDate(),
    };
    this.replace(saved);
    return Promise.resolve(this.detailsOf(saved));
  }

  transition(
    id: string,
    from: ProductStatus,
    transition: ProductTransition,
  ): Promise<boolean> {
    this.locks.assertLocked(id);
    const stored = this.rows.find((row) => row.id === id);
    if (stored === undefined || stored.status !== from) {
      return Promise.resolve(false);
    }
    const now = this.nextDate();
    this.replace({
      ...stored,
      status: transition.to,
      rejectionReason: transition.rejectionReason,
      submittedAt:
        transition.to === 'pending_review' ? now : stored.submittedAt,
      publishedAt: transition.to === 'published' ? now : stored.publishedAt,
      reviewedAt: transition.reviewerId === null ? stored.reviewedAt : now,
      updatedAt: now,
    });
    return Promise.resolve(true);
  }

  setAvailability(
    id: string,
    isAvailable: boolean,
    sizes: readonly SizeAvailabilityChange[],
  ): Promise<void> {
    this.locks.assertLocked(id);
    const stored = this.get(id);
    this.replace({
      ...stored,
      isAvailable,
      sizes: stored.sizes.map((size) => ({
        ...size,
        isAvailable:
          sizes.find((change) => change.sizeId === size.id)?.isAvailable ??
          size.isAvailable,
      })),
      updatedAt: this.nextDate(),
    });
    return Promise.resolve();
  }

  setFulfilment(id: string, fulfilment: ProductFulfilment): Promise<void> {
    this.locks.assertLocked(id);
    this.replace({ ...this.get(id), fulfilment, updatedAt: this.nextDate() });
    return Promise.resolve();
  }

  setPrices(id: string, changes: ProductPriceChanges): Promise<ProductDetails> {
    this.locks.assertLocked(id);
    const stored = this.get(id);
    const sizes = stored.sizes.map((size) => ({
      ...size,
      price:
        changes.sizes.find((change) => change.sizeId === size.id)?.price ??
        size.price,
    }));
    const content: ProductContent = {
      ...stored.content,
      sizes: stored.content.sizes.map((size, index) => ({
        ...size,
        price: sizes[index]?.price ?? size.price,
      })),
      cuttings: stored.content.cuttings.map((cutting) => ({
        ...cutting,
        extraPrice:
          changes.cuttings.find(
            (change) => change.cuttingStyleId === cutting.cuttingStyleId,
          )?.extraPrice ?? cutting.extraPrice,
      })),
      packagings: stored.content.packagings.map((option) => ({
        ...option,
        extraPrice:
          changes.packagings.find(
            (change) => change.packaging === option.packaging,
          )?.extraPrice ?? option.extraPrice,
      })),
    };
    const saved: StoredProduct = {
      ...stored,
      sizes,
      content,
      minPrice: this.minPriceOf(sizes),
      updatedAt: this.nextDate(),
    };
    this.replace(saved);
    return Promise.resolve(this.detailsOf(saved));
  }

  listPublic(
    filter: PublicProductFilter,
    page: PageRequest,
  ): Promise<Page<ProductSummary>> {
    return Promise.resolve(
      keysetPage(
        this.rows
          .filter(
            (row) =>
              this.isPublic(row) &&
              (filter.text === undefined ||
                this.matchesWords(row, filter.text)) &&
              (filter.categoryId === undefined ||
                row.content.categoryId === filter.categoryId) &&
              (filter.vendorId === undefined ||
                row.vendorId === filter.vendorId) &&
              (filter.meatTypeId === undefined ||
                row.content.meatTypeId === filter.meatTypeId) &&
              (filter.minPrice === undefined ||
                (row.minPrice !== null &&
                  !row.minPrice.isLessThan(filter.minPrice))) &&
              (filter.maxPrice === undefined ||
                (row.minPrice !== null &&
                  !row.minPrice.isGreaterThan(filter.maxPrice))) &&
              (filter.orderType === undefined ||
                row.content.orderType === filter.orderType) &&
              (filter.dishId === undefined ||
                row.content.dishId === filter.dishId),
          )
          .map((row) => this.summaryOf(row)),
        page,
      ),
    );
  }

  findPublic(id: string): Promise<ProductDetails | null> {
    const stored = this.rows.find(
      (row) => row.id === id && this.isVisible(row),
    );
    return Promise.resolve(
      stored === undefined ? null : this.detailsOf(stored),
    );
  }

  findCookOptions(id: string): Promise<AdminCookOption[]> {
    return Promise.resolve(this.cookOptionsOf(id));
  }

  replaceCookOptions(
    id: string,
    options: readonly CookOptionInput[],
  ): Promise<void> {
    this.locks.assertLocked(id);
    this.cookOptions = new Map([...this.cookOptions, [id, options]]);
    return Promise.resolve();
  }

  findSummaries(ids: readonly string[]): Promise<ProductSummary[]> {
    return Promise.resolve(
      this.rows
        .filter((row) => ids.includes(row.id))
        .map((row) => this.summaryOf(row)),
    );
  }

  private isPublic(row: StoredProduct): boolean {
    return row.isAvailable && this.isVisible(row);
  }

  /** As the public page: published, active vendor and category, available or not. */
  private isVisible(row: StoredProduct): boolean {
    return (
      row.status === 'published' &&
      !this.suspendedVendors.has(row.vendorId) &&
      this.lists.find('categories', row.content.categoryId)?.isActive === true
    );
  }

  /**
   * The content's sizes with ids: an existing id kept with its stored price, a new one
   * otherwise.
   */
  private sizesOf(
    content: ProductContent,
    previous: readonly ProductSize[],
  ): ProductSize[] {
    return content.sizes.map((size) => {
      const old = previous.find((kept) => kept.id === size.id);
      return {
        id: old?.id ?? this.newId(),
        approxWeightGrams: size.approxWeightGrams,
        price: old?.price ?? size.price,
        tag: size.tag,
        isAvailable: old?.isAvailable ?? true,
      };
    });
  }

  private detailsOf(row: StoredProduct): ProductDetails {
    const named = (
      list: 'categories' | 'meat_types' | 'cutting_styles' | 'exclusion_items',
      id: string,
    ) => ({
      id,
      name: this.lists.find(list, id)?.name ?? { ar: '?', en: '?' },
    });
    return {
      id: row.id,
      vendorId: row.vendorId,
      status: row.status,
      isAvailable: row.isAvailable,
      fulfilment: row.fulfilment,
      name: row.content.name,
      description: row.content.description,
      category: named('categories', row.content.categoryId),
      meatType:
        row.content.meatTypeId === null
          ? null
          : named('meat_types', row.content.meatTypeId),
      imageMediaIds: row.content.imageMediaIds,
      sizes: row.sizes,
      cuttings: row.content.cuttings.map((cutting) => ({
        cuttingStyleId: cutting.cuttingStyleId,
        name: named('cutting_styles', cutting.cuttingStyleId).name,
        extraPrice: cutting.extraPrice,
      })),
      packagings: row.content.packagings,
      exclusions: row.content.exclusionItemIds.map((id) =>
        named('exclusion_items', id),
      ),
      orderType: row.content.orderType,
      dishId: row.content.dishId,
      dish: this.dishOf(row),
      cookOptions: this.cookOptionsOf(row.id).map((option) => ({
        dishId: option.dishId,
        name: option.name,
        servesPeople: option.servesPeople,
        extraPrice: option.extraPrice,
      })),
      minPrice: row.minPrice,
      rejectionReason: row.rejectionReason,
      submittedAt: row.submittedAt,
      reviewedAt: row.reviewedAt,
      publishedAt: row.publishedAt,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  /** Every word of the query in the names; store names are left to the e2e tests. */
  private matchesWords(row: StoredProduct, text: string): boolean {
    const words = searchTextOf(text)
      .split(/\s+/)
      .filter((word) => [...word].length >= 2);
    const names = searchTextOf(`${row.content.name.ar} ${row.content.name.en}`);
    return words.length > 0 && words.every((word) => names.includes(word));
  }

  private summaryOf(row: StoredProduct): ProductSummary {
    return {
      id: row.id,
      vendorId: row.vendorId,
      categoryId: row.content.categoryId,
      meatTypeId: row.content.meatTypeId,
      status: row.status,
      isAvailable: row.isAvailable,
      name: row.content.name,
      minPrice: row.minPrice,
      minPriceWeightGrams: this.cheapestWeightOf(row.sizes),
      cheapestCuttingExtra: Money.min(
        row.content.cuttings.map((cutting) => cutting.extraPrice),
      ),
      coverMediaId: row.content.imageMediaIds[0] ?? null,
      orderType: row.content.orderType,
      dishId: row.content.dishId,
      dish: this.dishOf(row),
      cookOptionDishIds: this.cookOptionsOf(row.id).map(
        (option) => option.dishId,
      ),
      createdAt: row.createdAt,
    };
  }

  private dishOf(row: StoredProduct): ProductDish | null {
    const dish =
      row.content.dishId === null
        ? undefined
        : this.dishes.rows.find((entry) => entry.id === row.content.dishId);
    return dish === undefined
      ? null
      : { id: dish.id, name: dish.name, servesPeople: dish.servesPeople };
  }

  /** The lowest stored size price, null for none (the repository's aggregate). */
  private minPriceOf(sizes: readonly ProductSize[]): Money | null {
    return Money.min(sizes.map((size) => size.price));
  }

  /** The weight of the first of the cheapest sizes, null for none (the summary select). */
  private cheapestWeightOf(sizes: readonly ProductSize[]): number | null {
    const min = this.minPriceOf(sizes);
    const cheapest = sizes.find((size) => size.price.halalas === min?.halalas);
    return cheapest?.approxWeightGrams ?? null;
  }

  /** The product's cook options with their dishes, by dish name (unknown dishes left out). */
  private cookOptionsOf(id: string): AdminCookOption[] {
    return (this.cookOptions.get(id) ?? [])
      .flatMap((option) => {
        const dish = this.dishes.rows.find(
          (entry) => entry.id === option.dishId,
        );
        return dish === undefined
          ? []
          : [
              {
                dishId: dish.id,
                name: dish.name,
                servesPeople: dish.servesPeople,
                extraPrice: option.extraPrice,
                isActive: dish.isActive,
              },
            ];
      })
      .sort((a, b) =>
        a.name.ar < b.name.ar ? -1 : a.name.ar > b.name.ar ? 1 : 0,
      );
  }

  private get(id: string): StoredProduct {
    const stored = this.rows.find((row) => row.id === id);
    if (stored === undefined) {
      throw new Error(`No product ${id} in the fake`);
    }
    return stored;
  }

  private replace(stored: StoredProduct): void {
    this.rows = this.rows.map((row) => (row.id === stored.id ? stored : row));
  }

  private nextDate(): Date {
    this.clock += 1_000;
    return new Date(this.clock);
  }
}
