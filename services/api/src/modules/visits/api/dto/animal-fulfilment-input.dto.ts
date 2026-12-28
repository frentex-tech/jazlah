import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsUUID, ValidateIf } from 'class-validator';
import { IsCalendarDate } from '@common/decorators/is-calendar-date.decorator';
import { FULFILMENT_METHODS } from '@modules/orders';

/** How and on which day a scheduled animal is received. Carcass days have no slots, so there is no `slotId` (animals.md §4.3, C14). */
export class AnimalFulfilmentInputDto {
  @ApiProperty({
    enum: FULFILMENT_METHODS,
    enumName: 'FulfilmentMethod',
    example: 'delivery',
    description:
      '`delivery` or `pickup`, one of the options’ `fulfilmentMethods`.',
  })
  @IsIn(FULFILMENT_METHODS)
  method!: (typeof FULFILMENT_METHODS)[number];

  @ApiPropertyOptional({
    format: 'uuid',
    example: 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d',
    description:
      'Delivery only, and required for it: the customer’s address (UUID).',
  })
  @ValidateIf((dto: AnimalFulfilmentInputDto) => dto.method === 'delivery')
  @IsUUID()
  addressId?: string;

  @ApiProperty({
    example: '2027-01-04',
    description:
      'The day, Riyadh calendar `yyyy-MM-dd`, from GET /v1/customer/animals/{id}/days.',
  })
  @IsCalendarDate()
  date!: string;
}
