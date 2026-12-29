import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsUUID, ValidateIf } from 'class-validator';
import { FULFILMENT_METHODS } from '@modules/orders';

/** Which fulfilment method an animal's days are for (animals.md §4.3). */
export class AnimalDaysQueryDto {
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
    example: 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d',
    description:
      'Delivery only, and required for it, as in checkout: the customer’s address (UUID) whose zone is weighed.',
  })
  @ValidateIf((dto: AnimalDaysQueryDto) => dto.method === 'delivery')
  @IsUUID()
  deliveryAddressId?: string;
}
