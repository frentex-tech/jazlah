import { ApiProperty } from '@nestjs/swagger';

/** A listing's seller on the admin list (contract §5.3). */
export class AdminFeedListingSellerResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '3f2e1d0c-9b8a-4c7d-8e6f-5a4b3c2d1e01',
    description: 'The seller (UUID).',
  })
  id!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'مؤسسة الواحة للأعلاف',
    description: 'The seller’s name; null when they have none.',
  })
  name!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'الخرج',
    description: 'The seller’s city; null when their profile has none.',
  })
  city!: string | null;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    example: '2026-03-14T10:12:00.000Z',
    description: 'When they became a seller (UTC); null when unknown.',
  })
  sellerSince!: string | null;

  @ApiProperty({
    example: false,
    description: 'Whether they are banned from the feed now.',
  })
  feedBanned!: boolean;
}
