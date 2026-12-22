import { ApiProperty } from '@nestjs/swagger';

export class StuckRefundResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'uuid' })
  orderId!: string;

  @ApiProperty({ format: 'uuid' })
  userId!: string;

  @ApiProperty({ type: 'integer', minimum: 1 })
  amountHalalas!: number;

  @ApiProperty({ enum: ['pending', 'failed'] })
  status!: 'pending' | 'failed';

  @ApiProperty()
  overdue!: boolean;

  @ApiProperty()
  reason!: string;

  @ApiProperty({ format: 'date-time' })
  createdAt!: string;
}

export class RetryPendingRefundsResponseDto {
  @ApiProperty({ type: 'integer', minimum: 0 })
  processed!: number;
}
