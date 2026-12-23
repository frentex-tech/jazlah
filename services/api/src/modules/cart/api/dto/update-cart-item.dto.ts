import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsOptional, IsUUID, Max, Min } from 'class-validator';

/** Changes a line’s quantity (and its cook option), accepting today’s price. */
export class UpdateCartItemDto {
  @ApiProperty({
    type: 'integer',
    minimum: 1,
    maximum: 99,
    example: 2,
    description:
      'The new quantity, 1 to 99. Sending the same quantity accepts a changed price (clears PRICE_CHANGED).',
  })
  @IsInt()
  @Min(1)
  @Max(99)
  quantity!: number;

  @ApiPropertyOptional({
    type: String,
    format: 'uuid',
    nullable: true,
    example: '7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b',
    description:
      'The line’s new cook option («اطبخها لي», `cookOptions[].dishId`); null: not cooked any more; left out: unchanged. OPTION_NOT_IN_PRODUCT when the product does not offer it; FEATURE_DISABLED while kitchens are off; COOKING_CART_ISOLATED when it would mix cooking and other lines.',
  })
  @IsOptional()
  @IsUUID()
  cookDishId?: string | null;
}
