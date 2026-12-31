import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PRODUCT_ORDER_TYPES } from '../../domain/product-order-types.constants';
import type { ProductOrderType } from '../../domain/product-order-type.type';
import { ProductDishResponseDto } from './product-dish-response.dto';
import { LocalizedTextResponseDto } from '@common/dto/localized-text-response.dto';
import { PRODUCT_STATUSES } from '../../domain/product-statuses.constants';
import type { ProductStatus } from '../../domain/product-status.type';
import { ProductVendorResponseDto } from './product-vendor-response.dto';

/** A product in a list (public, a vendor's own, or the admins'). */
export class ProductCardResponseDto {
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
    format: 'uuid',
    example: '7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b',
    description: 'The id (UUID) of the product’s category.',
  })
  categoryId!: string;

  @ApiProperty({
    type: String,
    format: 'uuid',
    nullable: true,
    description:
      'The id (UUID) of the product’s meat type; null when it has none.',
    example: '7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b',
  })
  meatTypeId!: string | null;

  @ApiProperty({
    enum: PRODUCT_STATUSES,
    example: 'published',
    description:
      'Where the product is: `draft` (being written, not submitted), `pending_review` (waiting for admin review, not editable), `published` (live; content edits go through change requests), `rejected` (sent back with a reason; edit and submit again). Public lists hold only `published`.',
  })
  status!: ProductStatus;

  @ApiProperty({
    example: true,
    description:
      'Whether the product can be ordered now (the vendor’s on and off switch). Public lists hold only available products.',
  })
  isAvailable!: boolean;

  @ApiProperty({
    type: Number,
    nullable: true,
    example: 95000,
    description:
      'The lowest size price in halalas, VAT included (`95000` is 950.00 SAR), the "from" price of the card; null while the product has no size (a draft).',
  })
  minPriceHalalas!: number | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example:
      'https://cdn.example.com/catalog/product-image/2026/11/16/7f3a.webp',
    description:
      'The public URL of the first image, the cover; null while the product has no image.',
  })
  coverUrl!: string | null;

  @ApiProperty({
    description:
      'When the product was created, UTC ISO 8601; lists are ordered by it, newest first.',
    example: '2026-11-15T10:00:00.000Z',
  })
  createdAt!: Date;

  @ApiPropertyOptional({
    type: Number,
    nullable: true,
    example: 4.6,
    description:
      'The average order stars of the ratings of orders holding it, one decimal (RAT-API-1); null before the first rating and while `features.ratings` is off.',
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
      'The loyalty points the cheapest order of one unit earns under today’s earn rule (LOY-API-1): `minPriceHalalas` plus the cheapest cutting style’s extra when the product offers cutting styles (one is required; packaging is optional), at `pointsPerRiyal` × the amount in halalas ÷ 100, rounded down once (57.60 SAR at 3 points per riyal earns 172), as earned once delivered or collected. Null while `features.loyalty` is off (hide it), and always in the admin and vendor product lists. A guide: an order earns on what it actually costs after discounts.',
  })
  pointsToEarn?: number | null;

  @ApiPropertyOptional({
    type: 'integer',
    nullable: true,
    example: 12000,
    description:
      'The approximate weight in grams of the size `minPriceHalalas` belongs to (the cheapest one), to show beside the price; null while the product has no size (a draft). Always sent by the API; optional in the schema only so clients built before it still compile.',
  })
  minPriceWeightGrams?: number | null;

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
}
