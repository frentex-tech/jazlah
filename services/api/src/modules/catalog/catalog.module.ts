import { AddProductRatingUseCase } from './application/add-product-rating.use-case';
import { ReadDishesUseCase } from './application/read-dishes.use-case';
import { CreateDishUseCase } from './application/create-dish.use-case';
import { GetDishUseCase } from './application/get-dish.use-case';
import { GetProductCookingUseCase } from './application/get-product-cooking.use-case';
import { ListDishesUseCase } from './application/list-dishes.use-case';
import { ListPublicDishesUseCase } from './application/list-public-dishes.use-case';
import { ReplaceProductCookingUseCase } from './application/replace-product-cooking.use-case';
import { UpdateDishUseCase } from './application/update-dish.use-case';
import { CLOCK } from '@common/time/clock.port';
import { SystemClock } from '@common/time/system-clock';
import { DISH_REPOSITORY } from './domain/ports/dish.repository.port';
import { PrismaDishRepository } from './infrastructure/prisma-dish.repository';
import { PRODUCT_RATINGS } from './domain/ports/product-ratings.port';
import { PrismaProductRatings } from './infrastructure/prisma-product-ratings';
import { Module } from '@nestjs/common';
import { AuditModule } from '@infra/audit/audit.module';
import { MediaModule } from '@modules/media';
import { VendorsModule } from '@modules/vendors';
import { ListVendorIncompatibilitiesUseCase } from './application/list-vendor-incompatibilities.use-case';
import { ListVendorPickerItemsUseCase } from './application/list-vendor-picker-items.use-case';
import { AdminCatalogController } from './api/controllers/admin.controller';
import { AdminCookingController } from './api/controllers/admin-cooking.controller';
import { PublicCatalogController } from './api/controllers/public.controller';
import { VendorCatalogController } from './api/controllers/vendor.controller';
import { ApproveProductChangeRequestUseCase } from './application/approve-product-change-request.use-case';
import { ApproveProductUseCase } from './application/approve-product.use-case';
import { ChangeProductPricesUseCase } from './application/change-product-prices.use-case';
import { CreateCuttingPackagingIncompatibilityUseCase } from './application/create-cutting-packaging-incompatibility.use-case';
import { CreateProductUseCase } from './application/create-product.use-case';
import { CreateReferenceItemUseCase } from './application/create-reference-item.use-case';
import { DeleteCuttingPackagingIncompatibilityUseCase } from './application/delete-cutting-packaging-incompatibility.use-case';
import { GetProductUseCase } from './application/get-product.use-case';
import { PricingService } from './application/pricing.service';
import { ListReviewQueueUseCase } from './application/list-review-queue.use-case';
import { REVIEW_QUEUE_REPOSITORY } from './domain/ports/review-queue.repository.port';
import { PrismaReviewQueueRepository } from './infrastructure/prisma-review-queue.repository';
import { GetPublicProductUseCase } from './application/get-public-product.use-case';
import { ListCuttingPackagingIncompatibilitiesUseCase } from './application/list-cutting-packaging-incompatibilities.use-case';
import { ListProductChangeRequestsUseCase } from './application/list-product-change-requests.use-case';
import { ListProductsUseCase } from './application/list-products.use-case';
import { ListPublicProductsUseCase } from './application/list-public-products.use-case';
import { CountStoreProductsUseCase } from './application/count-store-products.use-case';
import { ReadCatalogNamesUseCase } from './application/read-catalog-names.use-case';
import { ReadAdhaProductsUseCase } from './application/read-adha-products.use-case';
import { ReadSizedProductsUseCase } from './application/read-sized-products.use-case';
import { ADHA_PRODUCT_REPOSITORY } from './domain/ports/adha-product.repository.port';
import { SIZED_PRODUCT_REPOSITORY } from './domain/ports/sized-product.repository.port';
import { PrismaAdhaProductRepository } from './infrastructure/prisma-adha-product.repository';
import { PrismaSizedProductRepository } from './infrastructure/prisma-sized-product.repository';
import { InvalidatePublicCatalogUseCase } from './application/invalidate-public-catalog.use-case';
import { ListPublicCategoriesUseCase } from './application/list-public-categories.use-case';
import { ListReferenceItemsUseCase } from './application/list-reference-items.use-case';
import { PublishPlatformProductUseCase } from './application/publish-platform-product.use-case';
import { RejectProductChangeRequestUseCase } from './application/reject-product-change-request.use-case';
import { RejectProductUseCase } from './application/reject-product.use-case';
import { SetProductAvailabilityUseCase } from './application/set-product-availability.use-case';
import { SetProductFulfilmentUseCase } from './application/set-product-fulfilment.use-case';
import { SubmitProductUseCase } from './application/submit-product.use-case';
import { UpdateProductContentUseCase } from './application/update-product-content.use-case';
import { UpdateReferenceItemUseCase } from './application/update-reference-item.use-case';
import { CATALOG_MEDIA } from './domain/ports/catalog-media.port';
import { CATALOG_VENDORS } from './domain/ports/catalog-vendors.port';
import { CUTTING_PACKAGING_INCOMPATIBILITY_REPOSITORY } from './domain/ports/cutting-packaging-incompatibility.repository.port';
import { PRODUCT_CHANGE_REQUEST_REPOSITORY } from './domain/ports/product-change-request.repository.port';
import { PRODUCT_REPOSITORY } from './domain/ports/product.repository.port';
import {
  PUBLIC_CATALOG_CACHE,
  type PublicCatalogCache,
} from './domain/ports/public-catalog-cache.port';
import { REFERENCE_LIST_REPOSITORY } from './domain/ports/reference-list.repository.port';
import { MediaServiceCatalogMedia } from './infrastructure/media-service-catalog-media';
import { PrismaCuttingPackagingIncompatibilityRepository } from './infrastructure/prisma-cutting-packaging-incompatibility.repository';
import { PrismaProductChangeRequestRepository } from './infrastructure/prisma-product-change-request.repository';
import { PrismaProductRepository } from './infrastructure/prisma-product.repository';
import { invalidateAfterWrites } from './infrastructure/invalidate-after-writes';
import { RedisPublicCatalogCache } from './infrastructure/redis-public-catalog-cache';
import { PrismaReferenceListRepository } from './infrastructure/prisma-reference-list.repository';
import { VendorDirectoryCatalogVendors } from './infrastructure/vendor-directory-catalog-vendors';

/**
 * The catalog module (four layers: products have a review state machine and prices):
 * the admin lists, the cutting and packaging rules, products with their options, their
 * review and change requests, and public browsing. Its vendor routes are covered by the
 * organisation status guard like every vendor route.
 */
@Module({
  imports: [AuditModule, MediaModule, VendorsModule],
  controllers: [
    VendorCatalogController,
    AdminCatalogController,
    AdminCookingController,
    PublicCatalogController,
  ],
  providers: [
    CreateReferenceItemUseCase,
    UpdateReferenceItemUseCase,
    ListReferenceItemsUseCase,
    ListPublicCategoriesUseCase,
    ListVendorPickerItemsUseCase,
    ListVendorIncompatibilitiesUseCase,
    CreateCuttingPackagingIncompatibilityUseCase,
    ListCuttingPackagingIncompatibilitiesUseCase,
    DeleteCuttingPackagingIncompatibilityUseCase,
    CreateProductUseCase,
    UpdateProductContentUseCase,
    SubmitProductUseCase,
    PublishPlatformProductUseCase,
    SetProductAvailabilityUseCase,
    SetProductFulfilmentUseCase,
    ChangeProductPricesUseCase,
    GetProductUseCase,
    ListProductsUseCase,
    ApproveProductUseCase,
    RejectProductUseCase,
    ListProductChangeRequestsUseCase,
    ApproveProductChangeRequestUseCase,
    RejectProductChangeRequestUseCase,
    ListPublicProductsUseCase,
    CountStoreProductsUseCase,
    ReadCatalogNamesUseCase,
    ReadAdhaProductsUseCase,
    {
      provide: ADHA_PRODUCT_REPOSITORY,
      useClass: PrismaAdhaProductRepository,
    },
    ReadSizedProductsUseCase,
    {
      provide: SIZED_PRODUCT_REPOSITORY,
      useClass: PrismaSizedProductRepository,
    },
    GetPublicProductUseCase,
    PricingService,
    ListReviewQueueUseCase,
    { provide: REVIEW_QUEUE_REPOSITORY, useClass: PrismaReviewQueueRepository },
    // Every write that can change what the public catalog shows forgets the cached
    // answers (invalidateAfterWrites): products, dishes, the admin lists (a category switched
    // off, a renamed cutting style) and the cutting and packaging rules.
    PrismaProductRepository,
    {
      provide: PRODUCT_REPOSITORY,
      inject: [PrismaProductRepository, PUBLIC_CATALOG_CACHE],
      useFactory: (
        repository: PrismaProductRepository,
        cache: PublicCatalogCache,
      ) =>
        invalidateAfterWrites(
          repository,
          [
            'saveContent',
            'transition',
            'setAvailability',
            'setFulfilment',
            'setPrices',
            'replaceCookOptions',
          ],
          cache,
        ),
    },
    PrismaReferenceListRepository,
    PrismaCuttingPackagingIncompatibilityRepository,
    { provide: PUBLIC_CATALOG_CACHE, useClass: RedisPublicCatalogCache },
    {
      provide: PRODUCT_CHANGE_REQUEST_REPOSITORY,
      useClass: PrismaProductChangeRequestRepository,
    },
    {
      provide: REFERENCE_LIST_REPOSITORY,
      inject: [PrismaReferenceListRepository, PUBLIC_CATALOG_CACHE],
      useFactory: (
        repository: PrismaReferenceListRepository,
        cache: PublicCatalogCache,
      ) => invalidateAfterWrites(repository, ['create', 'update'], cache),
    },
    {
      provide: CUTTING_PACKAGING_INCOMPATIBILITY_REPOSITORY,
      inject: [
        PrismaCuttingPackagingIncompatibilityRepository,
        PUBLIC_CATALOG_CACHE,
      ],
      useFactory: (
        repository: PrismaCuttingPackagingIncompatibilityRepository,
        cache: PublicCatalogCache,
      ) => invalidateAfterWrites(repository, ['create', 'delete'], cache),
    },
    { provide: CATALOG_MEDIA, useClass: MediaServiceCatalogMedia },
    { provide: CATALOG_VENDORS, useClass: VendorDirectoryCatalogVendors },
    { provide: PRODUCT_RATINGS, useClass: PrismaProductRatings },
    AddProductRatingUseCase,
    PrismaDishRepository,
    {
      // A dish switched off or renamed changes the products that cook it (QA KIT-1).
      provide: DISH_REPOSITORY,
      inject: [PrismaDishRepository, PUBLIC_CATALOG_CACHE],
      useFactory: (
        repository: PrismaDishRepository,
        cache: PublicCatalogCache,
      ) => invalidateAfterWrites(repository, ['create', 'update'], cache),
    },
    ReadDishesUseCase,
    CreateDishUseCase,
    UpdateDishUseCase,
    GetDishUseCase,
    ListDishesUseCase,
    ListPublicDishesUseCase,
    GetProductCookingUseCase,
    ReplaceProductCookingUseCase,
    { provide: CLOCK, useClass: SystemClock },
    InvalidatePublicCatalogUseCase,
  ],
  exports: [
    PricingService,
    GetPublicProductUseCase,
    ListPublicCategoriesUseCase,
    ListPublicProductsUseCase,
    CountStoreProductsUseCase,
    ReadCatalogNamesUseCase,
    ReadAdhaProductsUseCase,
    ReadSizedProductsUseCase,
    AddProductRatingUseCase,
    ReadDishesUseCase,
    ListVendorPickerItemsUseCase,
    InvalidatePublicCatalogUseCase,
  ],
})
export class CatalogModule {}
