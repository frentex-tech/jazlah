import { ApiProperty } from '@nestjs/swagger';

/** A refund of the request’s order (#122). */
export class AdminOccasionRefundResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '5e6f7081-92a3-4b4c-8d5e-6f708192a3b4',
    description: 'The refund (UUID).',
  })
  id!: string;

  @ApiProperty({ type: 'integer', example: 90750, description: 'In halalas.' })
  amountHalalas!: number;

  @ApiProperty({
    enum: ['original', 'wallet'],
    example: 'original',
    description: 'Back to the card, or to the wallet.',
  })
  destination!: 'original' | 'wallet';

  @ApiProperty({
    enum: ['pending', 'succeeded', 'failed'],
    example: 'pending',
    description: 'Where it is.',
  })
  status!: 'pending' | 'succeeded' | 'failed';

  @ApiProperty({
    format: 'date-time',
    example: '2027-01-05T09:00:00.000Z',
    description: 'When it was made (UTC).',
  })
  createdAt!: string;
}
