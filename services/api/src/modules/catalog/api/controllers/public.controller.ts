import { Controller, Get, Inject, Param, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { IdParamDto } from '@common/dto/id-param.dto';
import { ErrorCode } from '@common/errors/error-code.enum';
import { toNextCursor } from '@common/pagination/to-next-cursor';
import { toPageRequest } from '@common/pagination/to-page-request';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { GetPublicProductUseCase } from '../../application/get-public-product.use-case';
import { ListPublicProductsUseCase } from '../../application/list-public-products.use-case';
import { ListPublicCategoriesUseCase } from '../../application/list-public-categories.use-case';
import { ListPublicDishesUseCase } from '../../application/list-public-dishes.use-case';
import { PublicDishListResponseDto } from '../dto/public-dish-list-response.dto';
import {
  PUBLIC_CATALOG_CACHE,
  type PublicCatalogCache,
} from '../../domain/ports/public-catalog-cache.port';
import { ListPublicProductsQueryDto } from '../dto/list-public-products-query.dto';
import { ProductCardPageResponseDto } from '../dto/product-card-page-response.dto';
import { PublicProductResponseDto } from '../dto/public-product-response.dto';
import { PublicCategoryListResponseDto } from '../dto/public-category-list-response.dto';
import {
  CACHED_PRODUCT_CARD_PAGE,
  CACHED_PUBLIC_PRODUCT,
} from '../public-catalog-cache.schemas';
import { publicProductListCacheKey } from '../public-product-list-cache-key';
import { toProductCardResponse } from '../to-product-card-response';
import { toPublicProductResponse } from '../to-public-product-response';
import { toPublicProductFilter } from '../to-public-product-filter';
import { toReferenceItemResponse } from '../to-reference-item-response';
import { RequireFeatureFlag } from '@common/features/require-feature-flag.decorator';

/**
 * Browsing the catalog without signing in (FR-CAT-01, FR-CAT-03, FR-PRD-01 to 05, 07).
 * Only published, available products of active vendors in active categories appear; any
 * other product is NOT_FOUND, exactly like a missing one.
 *
 * The product list and a product's page are answered from the public catalog cache
 * (PublicCatalogCache: 30 seconds, forgotten at once by any catalog change). Both are the
 * same for everyone: no language, city or user changes them. Their time-dependent cooking
 * fields (`cookReadyDate`, `readyInMinutes`, `cookAvailability`, KIT-API-1) are cached
 * with them: up to 30 seconds old, accepted because checkout re-checks the day.
 */
@ApiTags(API_TAGS.publicCatalog.name)
@Controller('public')
export class PublicCatalogController {
  constructor(
    private readonly listCategories: ListPublicCategoriesUseCase,
    private readonly listProducts: ListPublicProductsUseCase,
    private readonly getProduct: GetPublicProductUseCase,
    private readonly listDishes: ListPublicDishesUseCase,
    @Inject(PUBLIC_CATALOG_CACHE) private readonly cache: PublicCatalogCache,
  ) {}

  @Get('categories')
  @ApiOperation({
    operationId: 'publicListCategories',
    summary: 'The active categories, in the order admins set',
    description:
      'Customer app and web, home screen and category menu; public, no sign-in needed. Every active category, by `sortOrder` (lower first), then oldest first. The whole list in one answer, not paged. An inactive category is left out, and so are its products everywhere in the public catalog. Filter products by a category with GET /v1/public/products?categoryId=….',
  })
  @ApiOkResponse({
    type: PublicCategoryListResponseDto,
    description: 'Every active category, in display order.',
  })
  @ApiErrorResponses(ErrorCode.RATE_LIMITED, ErrorCode.SERVICE_UNAVAILABLE)
  async categories(): Promise<PublicCategoryListResponseDto> {
    return {
      items: (await this.listCategories.execute()).map(toReferenceItemResponse),
    };
  }

  @Get('dishes')
  @RequireFeatureFlag('kitchens')
  @ApiOperation({
    operationId: 'publicListDishes',
    summary: 'The cooked dishes on sale, by name',
    description:
      'Customer app and web, the cooked dishes chips (مندي، مظبي، كبسة…); public, no sign-in needed. Every active dish an active kitchen cooks that at least one buyable `cooked` product is, by Arabic name; the whole list, not paged. List a chip’s products with GET /v1/public/products?dishId=…. FEATURE_DISABLED (404) while `features.kitchens` is off: hide the chips.',
  })
  @ApiOkResponse({
    type: PublicDishListResponseDto,
    description: 'Every dish on sale.',
  })
  @ApiErrorResponses(
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.RATE_LIMITED,
    ErrorCode.SERVICE_UNAVAILABLE,
  )
  async dishes(): Promise<PublicDishListResponseDto> {
    return {
      items: (await this.listDishes.execute()).map((dish) => ({
        id: dish.id,
        name: dish.name,
        servesPeople: dish.servesPeople,
      })),
    };
  }

  @Get('products')
  @ApiOperation({
    operationId: 'publicListProducts',
    summary: 'Products, newest first, with filters',
    description:
      'Customer app and web, product lists (home, a category, a store, search by price); public, no sign-in needed. Only products customers can buy: published, switched on (available), of an active (not suspended) vendor, in an active category. Newest first; keyset paging: send `nextCursor` back as `cursor` until it is null; no total count. ' +
      'Optional filters, combined: `categoryId`, `vendorId`, `meatTypeId`, `orderType` and `dishId` (KIT-API-1: cooked dishes; never listed while `features.kitchens` is off), and a range on the product’s lowest size price in halalas, VAT included (`minPriceHalalas`, `maxPriceHalalas`, both ends included; a range with min above max simply finds nothing), and `q`, a text of 2 to 100 characters the Arabic or English name must contain (Arabic diacritics, tatweel, alef forms, alef maqsura, teh marbuta and English case ignored). An unknown id finds nothing rather than an error.',
  })
  @ApiOkResponse({
    type: ProductCardPageResponseDto,
    description: 'One page of products as cards.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.RATE_LIMITED,
    ErrorCode.SERVICE_UNAVAILABLE,
  )
  async products(
    @Query() query: ListPublicProductsQueryDto,
  ): Promise<ProductCardPageResponseDto> {
    const load = async (): Promise<ProductCardPageResponseDto> => {
      const page = await this.listProducts.execute(
        toPublicProductFilter(query),
        toPageRequest(query),
      );
      return {
        items: page.items.map(toProductCardResponse),
        nextCursor: toNextCursor(page),
      };
    };
    const key = publicProductListCacheKey(query);
    return key === null
      ? load()
      : this.cache.remember(key, CACHED_PRODUCT_CARD_PAGE, load);
  }

  @Get('products/:id')
  @ApiOperation({
    operationId: 'publicGetProduct',
    summary: 'One product with every option',
    description:
      'Customer app and web, product page; public, no sign-in needed. The product with what a customer chooses from: sizes (approximate weight, price, availability, the default one), cutting styles (extra price), packagings, "without" items, the cutting and packaging pairs that may not be chosen together, and how it is fulfilled (delivery, pickup or both). Prices are integer halalas, VAT included. ' +
      'A product switched off (out of stock) is returned with `isAvailable` false: show it out of stock. NOT_FOUND for an unknown id and also for a product not published, of a suspended vendor or in an inactive category: show it as no longer available.',
  })
  @ApiOkResponse({
    type: PublicProductResponseDto,
    description: 'The product with every option.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.RATE_LIMITED,
    ErrorCode.SERVICE_UNAVAILABLE,
  )
  async product(
    @Param() params: IdParamDto,
  ): Promise<PublicProductResponseDto> {
    // A missing or hidden product throws NOT_FOUND from the load: never cached.
    return this.cache.remember(
      `product:${params.id}`,
      CACHED_PUBLIC_PRODUCT,
      async () =>
        toPublicProductResponse(await this.getProduct.execute(params.id)),
    );
  }
}
