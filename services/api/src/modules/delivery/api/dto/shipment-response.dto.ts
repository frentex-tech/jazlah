import { ApiProperty } from '@nestjs/swagger';
import { TimeWindowDto } from '@common/dto/time-window.dto';
import { SHIPMENT_STATUSES } from '../../domain/shipment-statuses.constants';
import type { ShipmentStatus } from '../../domain/shipment-status.type';
import { ShipmentHistoryResponseDto } from './shipment-history-response.dto';
export class ShipmentResponseDto {
  @ApiProperty({
    example: '7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b',
    format: 'uuid',
    description: 'Shipment ID.',
  })
  id!: string;
  @ApiProperty({
    example: '7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b',
    format: 'uuid',
    description: 'Order ID.',
  })
  orderId!: string;
  @ApiProperty({
    example: 'JZ-261221-0016',
    description: 'The order’s number, as staff and customers see it.',
  })
  orderNumber!: string;
  @ApiProperty({
    example: '2026-12-24',
    format: 'date',
    description:
      'The day this shipment was made for, Riyadh, `yyyy-MM-dd` (what `from`/`to` filter on). A reschedule cancels the shipment, which keeps its day, and makes a new one for the new day.',
  })
  deliveryDate!: string;
  @ApiProperty({
    type: TimeWindowDto,
    nullable: true,
    description:
      'The delivery window this shipment was made for, Riyadh time; null when the order has none.',
  })
  window!: TimeWindowDto | null;
  @ApiProperty({
    example: '7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b',
    format: 'uuid',
    description: 'Fulfilling vendor.',
  })
  vendorId!: string;
  @ApiProperty({
    example: 'manual',
    description: 'Provider recorded on this shipment.',
  })
  provider!: string;
  @ApiProperty({
    example: null,
    type: String,
    nullable: true,
    description: 'Provider reference; null in manual mode.',
  })
  externalId!: string | null;
  @ApiProperty({
    example: 'pending',
    enum: SHIPMENT_STATUSES,
    enumName: 'ShipmentStatus',
    description: 'Current status.',
  })
  status!: ShipmentStatus;
  @ApiProperty({
    example: true,
    description: 'Whether this is an open shipment.',
  })
  active!: boolean;
  @ApiProperty({
    example: null,
    type: String,
    nullable: true,
    description: 'Assigned courier.',
  })
  courierName!: string | null;
  @ApiProperty({
    example: null,
    type: String,
    nullable: true,
    description: 'Assigned courier phone.',
  })
  courierPhone!: string | null;
  @ApiProperty({
    example: null,
    type: String,
    nullable: true,
    description: 'Tracking link when supplied by provider.',
  })
  trackingUrl!: string | null;
  @ApiProperty({
    example: 10000,
    type: 'integer',
    minimum: 0,
    description: 'Cash due to courier, integer halalas.',
  })
  codAmountHalalas!: number;
  @ApiProperty({
    example: 1,
    type: 'integer',
    minimum: 1,
    description: 'Delivery attempt number for this order.',
  })
  attempts!: number;
  @ApiProperty({
    example: '2026-12-03T09:00:00.000Z',
    type: Date,
    description: 'Created at (UTC).',
  })
  createdAt!: Date;
  @ApiProperty({
    type: [ShipmentHistoryResponseDto],
    description: 'Append-only status history, oldest first.',
  })
  history!: readonly ShipmentHistoryResponseDto[];
}
