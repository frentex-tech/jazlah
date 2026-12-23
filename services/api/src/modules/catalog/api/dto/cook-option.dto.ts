import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsUUID, Max, Min } from 'class-validator';
import { PRODUCT_LIMITS } from '../../domain/product-limits.constants';

/** One cook option an admin sets (KIT-API-1): the dish and its extra per unit. */
export class CookOptionDto {
  @ApiProperty({
    format: 'uuid',
    example: '6d1f2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b',
    description:
      'The dish (from GET /v1/admin/dishes); an unknown one is NOT_FOUND, each once.',
  })
  @IsUUID()
  dishId!: string;

  @ApiProperty({
    minimum: 0,
    maximum: PRODUCT_LIMITS.maxCookHalalas,
    example: 6000,
    description:
      'The extra per unit for cooking it as this dish, in halalas, VAT included (`6000` is 60.00 SAR), 0 to 10,000,000; multiplied by the quantity.',
  })
  @IsInt()
  @Min(0)
  @Max(PRODUCT_LIMITS.maxCookHalalas)
  extraPriceHalalas!: number;
}
