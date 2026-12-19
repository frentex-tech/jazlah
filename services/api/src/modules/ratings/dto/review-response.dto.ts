import { ApiProperty } from '@nestjs/swagger';

/** One public review. */
export class ReviewResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '7d1e2f3a-0000-4000-8000-000000000001',
    description: 'The rating’s id.',
  })
  id!: string;

  @ApiProperty({
    example: 'محمد',
    description: 'The customer’s first name as on the order.',
  })
  authorName!: string;

  @ApiProperty({
    type: 'integer',
    example: 5,
    description:
      'Stars, 1 to 5: for the store’s stars on a store’s reviews, the order’s stars on a product’s.',
  })
  stars!: number;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'اللحم طازج والتوصيل بالوقت',
    description: 'The comment; null when none was written or an admin hid it.',
  })
  comment!: string | null;

  @ApiProperty({
    example: '2026-12-19T13:00:00.000Z',
    description: 'When it was rated.',
  })
  createdAt!: Date;
}
