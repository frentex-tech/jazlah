import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsUUID } from 'class-validator';
import { FULFILMENT_METHODS } from '@modules/orders';

/** Which fulfilment method the days are for. */
export class ListCheckoutDaysQueryDto {
  @ApiProperty({
    enum: FULFILMENT_METHODS,
    enumName: 'FulfilmentMethod',
    example: 'delivery',
    description: '`delivery` or `pickup`.',
  })
  @IsIn(FULFILMENT_METHODS)
  method!: (typeof FULFILMENT_METHODS)[number];

  @ApiPropertyOptional({
    format: 'uuid',
    description:
      "Delivery only: the address the customer has chosen, weighed instead of the cart's saved one (a cooking cart's kitchen zone, kitchens.md §5.5). An address that is not the customer's own answers like an unknown one: the zone is not weighed. Without it, the cart's saved address is used.",
  })
  @IsOptional()
  @IsUUID()
  deliveryAddressId?: string;
}
