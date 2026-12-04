import { ApiProperty } from '@nestjs/swagger';
export class CodSettlementResponseDto {
  @ApiProperty({
    example: '7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b',
    format: 'uuid',
    description: 'Settlement ID.',
  })
  id!: string;
  @ApiProperty({
    example: 'manual',
    description: 'Recorded delivery provider.',
  })
  provider!: string;
  @ApiProperty({
    example: 'MANUAL-2026-12-001',
    description: 'Provider settlement reference.',
  })
  reference!: string;
  @ApiProperty({ example: '2026-12', description: 'Period label.' })
  period!: string;
  @ApiProperty({
    example: 10000,
    type: 'integer',
    minimum: 0,
    description: 'Server-computed batch total in halalas.',
  })
  totalHalalas!: number;
  @ApiProperty({
    example: 'pending',
    enum: ['pending', 'settled'],
    description:
      'Pending reserves shipments; settled confirms receipt of cash.',
  })
  status!: 'pending' | 'settled';
  @ApiProperty({
    example: null,
    type: Date,
    nullable: true,
    description: 'When cash receipt was confirmed.',
  })
  settledAt!: Date | null;
  @ApiProperty({
    example: '2026-12-03T09:00:00.000Z',
    type: Date,
    description: 'Batch creation time.',
  })
  createdAt!: Date;
  @ApiProperty({
    example: ['7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b'],
    type: [String],
    format: 'uuid',
    description: 'Shipments in this batch.',
  })
  shipmentIds!: readonly string[];
}
