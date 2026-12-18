import { ApiProperty } from '@nestjs/swagger';
import { POINTS_TRANSACTION_TYPES } from '../../domain/points-transaction-types.constants';

/** One movement of the points balance. */
export class PointsTransactionResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b',
    description: 'The movement (UUID).',
  })
  id!: string;

  @ApiProperty({
    enum: POINTS_TRANSACTION_TYPES,
    enumName: 'PointsTransactionType',
    example: 'earn',
    description: 'Why it moved.',
  })
  type!: (typeof POINTS_TRANSACTION_TYPES)[number];

  @ApiProperty({
    type: 'integer',
    example: 191,
    description: 'How many points: positive added, negative taken.',
  })
  points!: number;

  @ApiProperty({
    type: 'integer',
    example: 1250,
    description: 'The balance after it.',
  })
  balanceAfterPoints!: number;

  @ApiProperty({
    type: String,
    format: 'uuid',
    nullable: true,
    example: '2b1c0d9e-8f7a-4b6c-9d5e-4f3a2b1c0d9e',
    description:
      'The order it is about (earn, redeem, reversal); null otherwise.',
  })
  orderId!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'JZ-261218-0042',
    description:
      'The number of the order it is about, as the customer sees it; null when it is about no order.',
  })
  orderNumber!: string | null;

  @ApiProperty({
    type: 'integer',
    nullable: true,
    example: 19_150,
    description:
      'That order’s total, VAT included, in halalas; null when it is about no order.',
  })
  orderAmountHalalas!: number | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'تعويض عن تأخير',
    description: 'The admin’s reason for an adjustment; null otherwise.',
  })
  note!: string | null;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    example: '2027-12-18T21:00:00.000Z',
    description:
      'When these points expire (UTC), for points added; null for points taken.',
  })
  expiresAt!: string | null;

  @ApiProperty({
    format: 'date-time',
    example: '2026-12-18T09:00:00.000Z',
    description: 'When (UTC).',
  })
  createdAt!: string;
}
