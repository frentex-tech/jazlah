import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PRODUCT_ORDER_TYPES } from '../../domain/product-order-types.constants';
import type { ProductOrderType } from '../../domain/product-order-type.type';
import { ProductDishResponseDto } from './product-dish-response.dto';
import { CookAvailabilityResponseDto } from './cook-availability-response.dto';
import { PublicCookOptionResponseDto } from './public-cook-option-response.dto';
import { LocalizedTextResponseDto } from '@common/dto/localized-text-response.dto';
import { OptionalLocalizedTextResponseDto } from '@common/dto/optional-localized-text-response.dto';
import { PRODUCT_FULFILMENTS } from '../../domain/product-fulfilments.constants';
import type { ProductFulfilment } from '../../domain/product-fulfilment.type';

import { NamedReferenceResponseDto } from './named-reference-response.dto';
import { IncompatiblePairResponseDto } from './incompatible-pair-response.dto';
import { ProductImageResponseDto } from './product-image-response.dto';
import { ProductPackagingResponseDto } from './product-packaging-response.dto';
import { ProductVendorResponseDto } from './product-vendor-response.dto';
import { PublicProductCuttingResponseDto } from './public-product-cutting-response.dto';
import { PublicProductSizeResponseDto } from './public-product-size-response.dto';

/** A product page for anyone (FR-PRD-01 to 05, 07): what it is and every option. */
export class PublicProductResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b',
    description: 'The product id (UUID).',
  })
  id!: string;

  @ApiProperty({
    type: ProductVendorResponseDto,
    description: 'The vendor selling the product.',
  })
  vendor!: ProductVendorResponseDto;

  @ApiProperty({
    type: LocalizedTextResponseDto,
    description: 'The product name in Arabic and English.',
  })
  name!: LocalizedTextResponseDto;

  @ApiProperty({
    type: OptionalLocalizedTextResponseDto,
    description:
      'The description in Arabic and English, each null when absent.',
  })
  description!: OptionalLocalizedTextResponseDto;

  @ApiProperty({
    type: NamedReferenceResponseDto,
    description: 'The product’s category, with its name.',
  })
  category!: NamedReferenceResponseDto;

  @ApiProperty({
    type: NamedReferenceResponseDto,
    nullable: true,
    description:
      'The product’s meat type, with its name; null when it has none.',
  })
  meatType!: NamedReferenceResponseDto | null;

  @ApiProperty({
    enum: PRODUCT_FULFILMENTS,
    example: 'both',
    description:
      'How the product reaches the customer: `delivery`, `pickup` or `both`.',
  })
  fulfilment!: ProductFulfilment;

  @ApiProperty({
    example: true,
    description:
      'Whether the product can be ordered now; `false`: out of stock (the page shows it, nothing can be added). An unavailable product is left out of the public list.',
  })
  isAvailable!: boolean;

  @ApiProperty({
    type: [ProductImageResponseDto],
    description: 'The images in display order, the first is the cover.',
  })
  images!: ProductImageResponseDto[];

  @ApiProperty({
    type: [PublicProductSizeResponseDto],
    description:
      'The sizes to choose from, in display order, each with its approximate weight, price and availability; at least one.',
  })
  sizes!: PublicProductSizeResponseDto[];

  @ApiProperty({
    type: String,
    format: 'uuid',
    nullable: true,
    example: '7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b',
    description:
      'The size chosen when the page opens: the first available size in display order; null when no size is available.',
  })
  defaultSizeId!: string | null;

  @ApiProperty({
    type: [PublicProductCuttingResponseDto],
    description:
      'The cutting styles to choose from, with their extra prices; empty when there is no cutting choice. With any, the customer must choose one (OPTION_REQUIRED).',
  })
  cuttings!: PublicProductCuttingResponseDto[];

  @ApiProperty({
    type: [ProductPackagingResponseDto],
    description:
      'The packagings to choose from (`trays`, `bags`, `vacuum`, `none`), with their extra prices; empty when there is no packaging choice.',
  })
  packagings!: ProductPackagingResponseDto[];

  @ApiProperty({
    type: [NamedReferenceResponseDto],
    description: 'The "without" items the customer may ask to leave out.',
  })
  exclusions!: NamedReferenceResponseDto[];

  @ApiProperty({
    type: [IncompatiblePairResponseDto],
    description:
      'Cutting style and packaging pairs among this product’s options that may not be chosen together (admin rules); the cart’s line price (CRT-API-1) will refuse one (INCOMPATIBLE_CUTTING_PACKAGING). Empty when none applies.',
  })
  incompatiblePairs!: IncompatiblePairResponseDto[];

  @ApiProperty({
    example: 95000,
    description:
      'The lowest size price in halalas, VAT included (`95000` is 950.00 SAR): the "from" price.',
  })
  minPriceHalalas!: number;

  @ApiPropertyOptional({
    type: Number,
    nullable: true,
    example: 4.6,
    description:
      'The average order stars of the ratings of orders holding it, one decimal (RAT-API-1), as on the cards; null before the first rating and while `features.ratings` is off.',
  })
  ratingAvg?: number | null;

  @ApiPropertyOptional({
    type: 'integer',
    nullable: true,
    example: 38,
    description:
      'How many ratings `ratingAvg` averages; null while `features.ratings` is off (hide the stars).',
  })
  ratingCount?: number | null;

  @ApiPropertyOptional({
    type: 'integer',
    nullable: true,
    example: 950,
    description:
      'The loyalty points the cheapest order of one unit earns under today’s earn rule (LOY-API-1): `minPriceHalalas` plus the cheapest cutting style’s extra when the product offers cutting styles (one is required; packaging is optional), at `pointsPerRiyal` × the amount in halalas ÷ 100, rounded down once (57.60 SAR at 3 points per riyal earns 172), as earned once delivered or collected. Null while `features.loyalty` is off (hide it). A guide: an order earns on what it actually costs after discounts.',
  })
  pointsToEarn?: number | null;

  @ApiPropertyOptional({
    enum: PRODUCT_ORDER_TYPES,
    example: 'ready_meat',
    description:
      'The kind of order it makes (KIT-API-1): `ready_meat`, `cooked` (a cooked dish of JAZLA, delivered only) or `adha`. Always sent by the API; optional in the schema only so clients built before it still compile.',
  })
  orderType!: ProductOrderType;

  @ApiPropertyOptional({
    type: String,
    format: 'uuid',
    nullable: true,
    example: null,
    description:
      'The dish a `cooked` product is (the id of `dish`, as product writes take it); null for every other type. Always sent by the API; optional in the schema only so clients built before it still compile.',
  })
  dishId!: string | null;

  @ApiPropertyOptional({
    type: ProductDishResponseDto,
    nullable: true,
    description:
      'The dish a `cooked` product is; null for every other type. Always sent by the API; optional in the schema only so clients built before it still compile.',
  })
  dish!: ProductDishResponseDto | null;

  @ApiPropertyOptional({
    type: 'integer',
    nullable: true,
    example: null,
    description:
      'How many people one unit serves: a `cooked` product only (its dish); null otherwise. Always sent by the API; optional in the schema only so clients built before it still compile.',
  })
  servesPeople!: number | null;

  @ApiPropertyOptional({
    type: String,
    format: 'date',
    nullable: true,
    example: null,
    description:
      'The earliest Riyadh day (`yyyy-MM-dd`) it can arrive cooked if ordered now (`cutoffs.cooked`): set on `cooked` products and on products with a cook option; null otherwise, while `features.kitchens` is off, when no day is open, and in the admin and vendor lists. Always sent by the API; optional in the schema only so clients built before it still compile.',
  })
  cookReadyDate!: string | null;

  @ApiPropertyOptional({
    type: 'integer',
    nullable: true,
    example: null,
    description:
      'Minutes from now until the delivery window opens on `cookReadyDate` (Riyadh): the soonest the cooked food can reach the customer; null exactly when `cookReadyDate` is. Answers may be cached up to 30 seconds. Always sent by the API; optional in the schema only so clients built before it still compile.',
  })
  readyInMinutes!: number | null;

  @ApiPropertyOptional({
    type: [PublicCookOptionResponseDto],
    description:
      'The dishes it can be cooked as, «اطبخها لي» (send one as `cookDishId` on the cart line), by dish name: only active dishes an active kitchen cooks; empty for none, for a `cooked` product, and while `features.kitchens` is off. Always sent by the API; optional in the schema only so clients built before it still compile.',
  })
  cookOptions!: PublicCookOptionResponseDto[];

  @ApiPropertyOptional({
    type: CookAvailabilityResponseDto,
    nullable: true,
    description:
      'When it can arrive cooked if ordered now: set on a `cooked` product and on a product with a cook option; null otherwise, while `features.kitchens` is off, and when no day is open. Always sent by the API; optional in the schema only so clients built before it still compile.',
  })
  cookAvailability!: CookAvailabilityResponseDto | null;
}
