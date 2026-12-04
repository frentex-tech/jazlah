import { ApiProperty } from '@nestjs/swagger';
export class CodOutstandingItemResponseDto {
  @ApiProperty({
    example: '7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b',
    format: 'uuid',
    description: 'Shipment that collected cash.',
  })
  shipmentId!: string;
  @ApiProperty({
    example: '7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b',
    format: 'uuid',
    description: 'Delivered order.',
  })
  orderId!: string;
  @ApiProperty({
    example: 'manual',
    description: 'Delivery provider owing this cash.',
  })
  provider!: string;
  @ApiProperty({
    example: 10000,
    type: 'integer',
    minimum: 0,
    description: 'Cash collected, in halalas.',
  })
  amountHalalas!: number;
  @ApiProperty({
    example: null,
    type: String,
    format: 'uuid',
    nullable: true,
    description: 'Pending batch, or null when unreserved.',
  })
  settlementId!: string | null;
}
