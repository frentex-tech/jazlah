import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsUUID, ValidateIf } from 'class-validator';
import type { OccasionFulfilment } from '../../domain/occasion-fulfilment.type';
import { OCCASION_FULFILMENTS } from '../../domain/occasion-fulfilments.constants';

/** Which availability to read: how the carcasses arrive, and where. */
export class OccasionAvailabilityQueryDto {
  @ApiProperty({
    enum: OCCASION_FULFILMENTS,
    enumName: 'OccasionFulfilment',
    example: 'delivery',
    description: '`delivery` or `pickup`.',
  })
  @IsIn(OCCASION_FULFILMENTS)
  fulfilment!: OccasionFulfilment;

  @ApiPropertyOptional({
    format: 'uuid',
    example: 'c3d1e2f3-0a4b-4c5d-9e6f-7a8b9c0d1e2f',
    description:
      'One of the customer’s saved addresses; required for delivery (NOT_FOUND for another’s), ignored for pickup.',
  })
  @ValidateIf(
    (dto: OccasionAvailabilityQueryDto) => dto.fulfilment === 'delivery',
  )
  @IsUUID()
  addressId?: string;
}
