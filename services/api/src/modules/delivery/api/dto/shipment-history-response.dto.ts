import { ApiProperty } from '@nestjs/swagger';
import { SHIPMENT_STATUSES } from '../../domain/shipment-statuses.constants';
import type { ShipmentStatus } from '../../domain/shipment-status.type';
export class ShipmentHistoryResponseDto {
  @ApiProperty({
    example: null,
    enum: SHIPMENT_STATUSES,
    enumName: 'ShipmentStatus',
    nullable: true,
    description: 'Previous status; null on creation.',
  })
  fromStatus!: ShipmentStatus | null;
  @ApiProperty({
    example: 'Example',
    enum: SHIPMENT_STATUSES,
    enumName: 'ShipmentStatus',
    description: 'Saved status.',
  })
  toStatus!: ShipmentStatus;
  @ApiProperty({
    example: null,
    type: String,
    format: 'uuid',
    nullable: true,
    description: 'Acting staff ID, null for system.',
  })
  actorId!: string | null;
  @ApiProperty({
    example: '2026-12-03T09:00:00.000Z',
    type: Date,
    description: 'When this move committed (UTC).',
  })
  createdAt!: Date;
}
