import { ApiProperty } from '@nestjs/swagger';

/** The seller as a listing shows them (feed.md §3.2): the approved application's name and city. */
export class FeedListingSellerResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '3f2e1d0c-9b8a-4c7d-8e6f-5a4b3c2d1e01',
    description: 'The seller (user id).',
  })
  id!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'مؤسسة الواحة للأعلاف',
    description:
      'The business name of the approved application; null only if it no longer exists.',
  })
  name!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'الخرج',
    description: 'The city of the approved application; null as `name`.',
  })
  city!: string | null;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    example: '2026-03-14T10:12:00.000Z',
    description: 'When the seller was approved: «عضو منذ مارس 2026».',
  })
  sellerSince!: string | null;
}
