import { ApiProperty } from '@nestjs/swagger';

/** A rating, as the admin moderates it. */
export class AdminRatingResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '7d1e2f3a-0000-4000-8000-000000000001',
    description: 'The rating’s id.',
  })
  id!: string;

  @ApiProperty({
    format: 'uuid',
    example: '3f11991c-0000-4000-8000-000000000002',
    description: 'The rated order.',
  })
  orderId!: string;

  @ApiProperty({ example: 'JZ-10042', description: 'The order’s number.' })
  orderNumber!: string;

  @ApiProperty({
    format: 'uuid',
    example: '6b7c8d9e-0000-4000-8000-00000000000a',
    description: 'The order’s store.',
  })
  vendorId!: string;

  @ApiProperty({
    format: 'uuid',
    example: '25a6dd28-0000-4000-8000-000000000003',
    description: 'The customer who rated.',
  })
  customerId!: string;

  @ApiProperty({
    example: 'محمد',
    description: 'The name the public review shows.',
  })
  authorName!: string;

  @ApiProperty({
    type: 'integer',
    example: 5,
    description: 'The order, 1 to 5.',
  })
  orderStars!: number;

  @ApiProperty({
    type: 'integer',
    example: 4,
    description: 'The store, 1 to 5.',
  })
  vendorStars!: number;

  @ApiProperty({
    type: 'integer',
    nullable: true,
    example: 5,
    description: 'The delivery, 1 to 5; null when not given (pickup).',
  })
  deliveryStars!: number | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'اللحم طازج والتوصيل بالوقت',
    description: 'The comment, also when hidden; null when none was written.',
  })
  comment!: string | null;

  @ApiProperty({
    example: false,
    description:
      'Hidden: the comment no longer shows publicly; the stars still count.',
  })
  isHidden!: boolean;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'ألفاظ غير لائقة',
    description: 'Why it was hidden; null unless hidden.',
  })
  hiddenReason!: string | null;

  @ApiProperty({
    type: Date,
    nullable: true,
    example: '2026-12-19T14:00:00.000Z',
    description: 'When it was hidden; null unless hidden.',
  })
  hiddenAt!: Date | null;

  @ApiProperty({
    example: '2026-12-19T13:00:00.000Z',
    description: 'When it was rated.',
  })
  createdAt!: Date;
}
