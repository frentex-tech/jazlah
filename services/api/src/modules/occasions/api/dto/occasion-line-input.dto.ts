import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsUUID,
  Max,
  Min,
} from 'class-validator';
import { PRODUCT_PACKAGINGS } from '@modules/catalog';

/** One line of a request: a product, its size, how many, and optional options («اختر الذبيحة»). */
export class OccasionLineInputDto {
  @ApiProperty({
    format: 'uuid',
    example: 'a1f0c2d4-5b6e-4f70-8a91-b2c3d4e5f607',
    description:
      'The product, one of `GET /v1/customer/occasions/products` (OCCASION_PRODUCT_NOT_OFFERED otherwise).',
  })
  @IsUUID()
  productId!: string;

  @ApiProperty({
    format: 'uuid',
    example: '5e1f2a3b-4c5d-4e6f-8091-a2b3c4d5e6f7',
    description: 'The size (`sizes[].id` of the product).',
  })
  @IsUUID()
  sizeId!: string;

  @ApiProperty({
    type: 'integer',
    minimum: 1,
    maximum: 100,
    example: 2,
    description: 'How many carcasses, 1 to 100.',
  })
  @IsInt()
  @Min(1)
  @Max(100)
  quantity!: number;

  @ApiPropertyOptional({
    type: String,
    format: 'uuid',
    nullable: true,
    example: 'c7d8e9f0-1a2b-4c3d-8e4f-5a6b7c8d9e0f',
    description:
      'The cut (`cuttings[].cuttingStyleId`); null or left out: the product’s first cut, or none when it has none.',
  })
  @IsOptional()
  @IsUUID()
  cuttingStyleId?: string | null;

  @ApiPropertyOptional({
    enum: PRODUCT_PACKAGINGS,
    nullable: true,
    example: 'vacuum',
    description:
      'The packaging (`packagings[].packaging`); null or left out: the product’s first packaging, or none when it has none.',
  })
  @IsOptional()
  @IsIn(PRODUCT_PACKAGINGS)
  packaging?: (typeof PRODUCT_PACKAGINGS)[number] | null;

  @ApiPropertyOptional({
    type: [String],
    format: 'uuid',
    example: [],
    description:
      'The "without" items (`exclusions[].id`), each once, at most 20; left out: none.',
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @ArrayUnique()
  @IsUUID('all', { each: true })
  exclusionItemIds?: string[];

  @ApiPropertyOptional({
    type: String,
    format: 'uuid',
    nullable: true,
    example: null,
    description:
      'A cook option’s dish of the product («اطبخها لي»; delivery only: FULFILMENT_NOT_SUPPORTED for pickup). Every line of a request is cooked or none is: OCCASION_COOKING_MIXED (`details.lineIndex`). COOK_OPTION_INVALID (`details.lineIndex`) for a dish the product does not offer now (none while the `kitchens` flag is off).',
  })
  @IsOptional()
  @IsUUID()
  cookDishId?: string | null;
}
