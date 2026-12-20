import { ApiProperty } from '@nestjs/swagger';
import { COMPLAINT_REASONS } from '../complaint-reasons.constants';
import { CUSTOMER_COMPLAINT_STATUSES } from '../customer-complaint-statuses.constants';
import { REFUND_CHOICES } from '@modules/orders';

/** A complaint as its customer sees it. */
export class ComplaintResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '9d2f1a7b-3c4e-4f5a-8b6c-7d8e9f0a1b2c',
    description: 'The complaint (UUID).',
  })
  id!: string;

  @ApiProperty({
    example: 'C-3021',
    description: 'Its number, for talking to support.',
  })
  number!: string;

  @ApiProperty({
    format: 'uuid',
    example: '7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b',
    description: 'The order (UUID).',
  })
  orderId!: string;

  @ApiProperty({ example: 'JZ-261122', description: 'The order number.' })
  orderNumber!: string;

  @ApiProperty({
    enum: COMPLAINT_REASONS,
    example: 'product_quality',
    description: 'What it is about.',
  })
  type!: (typeof COMPLAINT_REASONS)[number];

  @ApiProperty({
    example: 'اللحم وصل وفيه ريحة غير طبيعية',
    description: 'What the customer wrote.',
  })
  description!: string;

  @ApiProperty({
    type: [String],
    example: ['https://files.jazla-sa.com/complaints/1.jpg'],
    description: 'The photos, short-lived links.',
  })
  photoUrls!: string[];

  @ApiProperty({
    enum: CUSTOMER_COMPLAINT_STATUSES,
    example: 'open',
    description:
      '`open` (nobody on it yet), `in_review`, `resolved` or `rejected`.',
  })
  status!: (typeof CUSTOMER_COMPLAINT_STATUSES)[number];

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'نعتذر منك، رجعنا لك المبلغ في المحفظة',
    description: 'Jazlah’s answer; null until resolved or rejected.',
  })
  adminReply!: string | null;

  @ApiProperty({
    type: 'integer',
    example: 5000,
    description: 'The refund given, in halalas; 0 for none.',
  })
  refundHalalas!: number;

  @ApiProperty({
    enum: REFUND_CHOICES,
    nullable: true,
    example: 'wallet',
    description:
      'Where the refund went: `card` when any of it went back to the card that paid (the rest beyond what the card takes goes to the wallet), otherwise `wallet`, also when `card` was asked of an order paid without a card. Null with no refund.',
  })
  refundDestination!: (typeof REFUND_CHOICES)[number] | null;

  @ApiProperty({
    type: String,
    format: 'date-time',
    example: '2026-12-18T09:00:00.000Z',
    description: 'When it was sent (UTC).',
  })
  createdAt!: Date;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    example: '2026-12-18T12:00:00.000Z',
    description: 'When it was resolved or rejected (UTC); null until then.',
  })
  resolvedAt!: Date | null;
}
