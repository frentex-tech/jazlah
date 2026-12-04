import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';
import { SHIPMENT_STATUSES } from '../../domain/shipment-statuses.constants';
import type { ShipmentStatus } from '../../domain/shipment-status.type';
export class ChangeShipmentStatusDto {
  @ApiProperty({
    example: 'pending',
    description:
      'Next adjacent status. Assignment requires the assign endpoint; retries and returns are admin-only.',
    enum: SHIPMENT_STATUSES,
    enumName: 'ShipmentStatus',
  })
  @IsIn(SHIPMENT_STATUSES)
  status!: ShipmentStatus;
}
