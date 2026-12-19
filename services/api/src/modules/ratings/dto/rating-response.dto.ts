import { ApiProperty } from '@nestjs/swagger';

/** The customer's own rating of an order. */
export class RatingResponseDto {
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
    description: 'The comment; null when none was written.',
  })
  comment!: string | null;

  @ApiProperty({
    example: '2026-12-19T13:00:00.000Z',
    description: 'When it was rated.',
  })
  createdAt!: Date;
}
