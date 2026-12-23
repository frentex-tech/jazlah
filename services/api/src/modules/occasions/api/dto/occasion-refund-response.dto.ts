import { ApiProperty } from '@nestjs/swagger';

/** A refund of the request’s order (#122); none while nothing is paid. */
export class OccasionRefundResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '6f5e4d3c-2b1a-4098-8765-43210fedcba9',
    description: 'The refund (UUID).',
  })
  id!: string;

  @ApiProperty({
    type: 'integer',
    example: 90_750,
    description: 'How much, halalas.',
  })
  amountHalalas!: number;

  @ApiProperty({
    enum: ['original', 'wallet'],
    enumName: 'OccasionRefundDestination',
    example: 'original',
    description:
      '`original`: back to the card; `wallet`: to the Jazlah wallet.',
  })
  destination!: 'original' | 'wallet';

  @ApiProperty({
    enum: ['pending', 'succeeded', 'failed'],
    enumName: 'OccasionRefundStatus',
    example: 'succeeded',
    description: 'Where it is.',
  })
  status!: 'pending' | 'succeeded' | 'failed';

  @ApiProperty({
    format: 'date-time',
    example: '2027-01-05T10:00:00.000Z',
    description: 'When it was made (UTC).',
  })
  createdAt!: string;
}
