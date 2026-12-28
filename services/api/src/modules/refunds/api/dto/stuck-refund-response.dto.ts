import { ApiProperty } from '@nestjs/swagger';

export class StuckRefundResponseDto {
  @ApiProperty({
    format: 'uuid',
    description: 'The refund ID.',
    example: '3c1f8e2a-5b7d-4c9e-a1f0-6d2b8c4e7a90',
  })
  id!: string;

  @ApiProperty({
    format: 'uuid',
    description: 'The order ID.',
    example: '11111111-2222-4333-8444-555555555555',
  })
  orderId!: string;

  @ApiProperty({
    format: 'uuid',
    description: 'The customer user ID.',
    example: '22222222-3333-4444-8555-666666666666',
  })
  userId!: string;

  @ApiProperty({
    type: 'integer',
    minimum: 1,
    description: 'Refund amount in halalas.',
    example: 5000,
  })
  amountHalalas!: number;

  @ApiProperty({
    enum: ['pending', 'failed'],
    description: 'Current status of the stuck card refund.',
    example: 'failed',
  })
  status!: 'pending' | 'failed';

  @ApiProperty({
    description: 'True when pending past the 24-hour overdue threshold.',
    example: true,
  })
  overdue!: boolean;

  @ApiProperty({
    description: 'Reason recorded when the refund was created.',
    example: 'cancelled',
  })
  reason!: string;

  @ApiProperty({
    format: 'date-time',
    description: 'When the refund was created (ISO 8601).',
    example: '2026-12-21T10:00:00.000Z',
  })
  createdAt!: string;
}

export class RetryPendingRefundsResponseDto {
  @ApiProperty({
    type: 'integer',
    minimum: 0,
    description:
      'Number of pending card refunds sent successfully in this pass.',
    example: 2,
  })
  sent!: number;

  @ApiProperty({
    type: 'integer',
    minimum: 0,
    description: 'Number of pending card refunds that failed in this pass.',
    example: 1,
  })
  failed!: number;
}
