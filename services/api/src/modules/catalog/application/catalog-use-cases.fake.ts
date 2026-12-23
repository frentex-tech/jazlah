import { ListVendorIncompatibilitiesUseCase } from './list-vendor-incompatibilities.use-case';
import { ListVendorPickerItemsUseCase } from './list-vendor-picker-items.use-case';
import { InMemoryAuditLog } from '@infra/audit/in-memory-audit-log.fake';
import type { TransactionRunner } from '@infra/database/transaction-runner';
import { InMemoryCatalogMedia } from '../domain/fakes/in-memory-catalog-media.fake';
import { InMemoryCatalogVendors } from '../domain/fakes/in-memory-catalog-vendors.fake';
import { InMemoryCuttingPackagingIncompatibilities } from '../domain/fakes/in-memory-cutting-packaging-incompatibilities.fake';
import { InMemoryProductChangeRequests } from '../domain/fakes/in-memory-product-change-requests.fake';
import { InMemoryProductLocks } from '../domain/fakes/in-memory-product-locks.fake';
import { InMemoryProductPoints } from '../domain/fakes/in-memory-product-points.fake';
import { InMemoryProductRatings } from '../domain/fakes/in-memory-product-ratings.fake';
import { InMemoryProductRepository } from '../domain/fakes/in-memory-product.repository.fake';
import { InMemoryReferenceLists } from '../domain/fakes/in-memory-reference-lists.fake';
import { ApproveProductChangeRequestUseCase } from './approve-product-change-request.use-case';
import { ApproveProductUseCase } from './approve-product.use-case';
import { ChangeProductPricesUseCase } from './change-product-prices.use-case';
import { CreateCuttingPackagingIncompatibilityUseCase } from './create-cutting-packaging-incompatibility.use-case';
import { CreateProductUseCase } from './create-product.use-case';
import { CreateReferenceItemUseCase } from './create-reference-item.use-case';
import { DeleteCuttingPackagingIncompatibilityUseCase } from './delete-cutting-packaging-incompatibility.use-case';
import { GetProductUseCase } from './get-product.use-case';
import { GetPublicProductUseCase } from './get-public-product.use-case';
import { ListCuttingPackagingIncompatibilitiesUseCase } from './list-cutting-packaging-incompatibilities.use-case';
import { ListProductChangeRequestsUseCase } from './list-product-change-requests.use-case';
import { ListProductsUseCase } from './list-products.use-case';
import { ListPublicCategoriesUseCase } from './list-public-categories.use-case';
import { ListPublicProductsUseCase } from './list-public-products.use-case';
import { ListReferenceItemsUseCase } from './list-reference-items.use-case';
import { PublishPlatformProductUseCase } from './publish-platform-product.use-case';
import { RejectProductChangeRequestUseCase } from './reject-product-change-request.use-case';
import { RejectProductUseCase } from './reject-product.use-case';
import { SetProductAvailabilityUseCase } from './set-product-availability.use-case';
import { SetProductFulfilmentUseCase } from './set-product-fulfilment.use-case';
import { SubmitProductUseCase } from './submit-product.use-case';
import { UpdateProductContentUseCase } from './update-product-content.use-case';
import { UpdateReferenceItemUseCase } from './update-reference-item.use-case';
import { ListReviewQueueUseCase } from './list-review-queue.use-case';
import { InMemoryReviewQueue } from '../domain/fakes/in-memory-review-queue.fake';
import { FixedClock } from '@common/time/fixed-clock.fake';
import { InMemoryCookSchedule } from '../domain/fakes/in-memory-cook-schedule.fake';
import { InMemoryCookableDishes } from '../domain/fakes/in-memory-cookable-dishes.fake';
import { InMemoryDishKitchenCounts } from '../domain/fakes/in-memory-dish-kitchen-counts.fake';
import { InMemoryDishes } from '../domain/fakes/in-memory-dishes.fake';
import { CreateDishUseCase } from './create-dish.use-case';
import { FixedFeatureFlags } from './fixed-feature-flags.fake';
import { GetDishUseCase } from './get-dish.use-case';
import { GetProductCookingUseCase } from './get-product-cooking.use-case';
import { ListDishesUseCase } from './list-dishes.use-case';
import { ListPublicDishesUseCase } from './list-public-dishes.use-case';
import { ReadDishesUseCase } from './read-dishes.use-case';
import { ReplaceProductCookingUseCase } from './replace-product-cooking.use-case';
import { UpdateDishUseCase } from './update-dish.use-case';

/**
 * Every use case of the catalog wired to the in-memory fakes, for the unit tests: no
 * database, no Nest application. A fake transaction puts back what its work wrote to
 * the fakes when the work throws, as a rollback would, and holds the product locks taken
 * in it until it ends (a write without its product's lock throws).
 */
export function buildCatalogUseCases() {
  const lists = new InMemoryReferenceLists();
  const rules = new InMemoryCuttingPackagingIncompatibilities();
  const locks = new InMemoryProductLocks();
  const dishes = new InMemoryDishes();
  const products = new InMemoryProductRepository(lists, locks, dishes);
  const flags = new FixedFeatureFlags();
  const cookable = new InMemoryCookableDishes();
  const kitchenCounts = new InMemoryDishKitchenCounts();
  const cookSchedule = new InMemoryCookSchedule();
  // 2026-12-23 19:00 UTC, 22:00 in Riyadh.
  const clock = new FixedClock(new Date('2026-12-23T19:00:00.000Z'));
  const changeRequests = new InMemoryProductChangeRequests(locks);
  const media = new InMemoryCatalogMedia();
  const vendors = new InMemoryCatalogVendors();
  const audit = new InMemoryAuditLog();
  const ratings = new InMemoryProductRatings();
  const points = new InMemoryProductPoints();

  const transactions: Pick<TransactionRunner, 'run'> = {
    async run<T>(work: () => Promise<T>): Promise<T> {
      const before = {
        products: products.rows,
        cookOptions: products.cookOptions,
        changeRequests: changeRequests.rows,
        audit: audit.rows,
      };
      locks.begin();
      try {
        return await work();
      } catch (error) {
        products.rows = before.products;
        products.cookOptions = before.cookOptions;
        changeRequests.rows = before.changeRequests;
        audit.rows = before.audit;
        throw error;
      } finally {
        locks.end();
      }
    },
  };

  return {
    lists,
    rules,
    products,
    dishes,
    flags,
    cookable,
    kitchenCounts,
    cookSchedule,
    clock,
    changeRequests,
    media,
    vendors,
    audit,
    ratings,
    points,
    createReferenceItem: new CreateReferenceItemUseCase(lists, media),
    updateReferenceItem: new UpdateReferenceItemUseCase(lists, media),
    listReferenceItems: new ListReferenceItemsUseCase(lists, media),
    listPublicCategories: new ListPublicCategoriesUseCase(lists, media),
    listVendorPickerItems: new ListVendorPickerItemsUseCase(lists),
    listVendorIncompatibilities: new ListVendorIncompatibilitiesUseCase(
      rules,
      lists,
    ),
    createIncompatibility: new CreateCuttingPackagingIncompatibilityUseCase(
      rules,
      lists,
    ),
    listIncompatibilities: new ListCuttingPackagingIncompatibilitiesUseCase(
      rules,
    ),
    deleteIncompatibility: new DeleteCuttingPackagingIncompatibilityUseCase(
      rules,
    ),
    createProduct: new CreateProductUseCase(
      products,
      lists,
      media,
      vendors,
      transactions,
      dishes,
      flags,
    ),
    updateContent: new UpdateProductContentUseCase(
      products,
      changeRequests,
      lists,
      media,
      vendors,
      audit,
      transactions,
      dishes,
      flags,
    ),
    readDishes: new ReadDishesUseCase(dishes),
    createDish: new CreateDishUseCase(
      dishes,
      flags,
      audit,
      transactions,
      kitchenCounts,
    ),
    updateDish: new UpdateDishUseCase(
      dishes,
      flags,
      audit,
      transactions,
      kitchenCounts,
    ),
    getDish: new GetDishUseCase(dishes, flags, kitchenCounts),
    listDishes: new ListDishesUseCase(dishes, flags, kitchenCounts),
    listPublicDishes: new ListPublicDishesUseCase(dishes, flags, cookable),
    getCooking: new GetProductCookingUseCase(products, flags),
    replaceCooking: new ReplaceProductCookingUseCase(
      products,
      dishes,
      vendors,
      flags,
      audit,
      transactions,
    ),
    submitProduct: new SubmitProductUseCase(products, media, transactions),
    publishPlatformProduct: new PublishPlatformProductUseCase(
      products,
      media,
      vendors,
      audit,
      transactions,
    ),
    setAvailability: new SetProductAvailabilityUseCase(
      products,
      media,
      vendors,
      transactions,
    ),
    setFulfilment: new SetProductFulfilmentUseCase(
      products,
      media,
      vendors,
      transactions,
    ),
    changePrices: new ChangeProductPricesUseCase(
      products,
      media,
      vendors,
      audit,
      transactions,
    ),
    getProduct: new GetProductUseCase(products, changeRequests, media),
    listProducts: new ListProductsUseCase(products, media, vendors, ratings),
    approveProduct: new ApproveProductUseCase(
      products,
      media,
      audit,
      transactions,
    ),
    rejectProduct: new RejectProductUseCase(
      products,
      media,
      audit,
      transactions,
    ),
    listChangeRequests: new ListProductChangeRequestsUseCase(
      changeRequests,
      media,
    ),
    approveChangeRequest: new ApproveProductChangeRequestUseCase(
      products,
      changeRequests,
      media,
      audit,
      transactions,
    ),
    rejectChangeRequest: new RejectProductChangeRequestUseCase(
      products,
      changeRequests,
      audit,
      transactions,
    ),
    listPublicProducts: new ListPublicProductsUseCase(
      products,
      media,
      vendors,
      ratings,
      points,
      clock,
      cookSchedule,
    ),
    listReviewQueue: new ListReviewQueueUseCase(
      new InMemoryReviewQueue(products, changeRequests),
      vendors,
    ),
    getPublicProduct: new GetPublicProductUseCase(
      products,
      media,
      vendors,
      rules,
      ratings,
      points,
      clock,
      cookSchedule,
    ),
  };
}

export type CatalogKit = ReturnType<typeof buildCatalogUseCases>;
