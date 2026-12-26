import { ApiProperty } from '@nestjs/swagger';
import { FeedTypeRefResponseDto } from './feed-type-ref-response.dto';

/** A customer's feed seller application (feed.md §3.8). */
export class FeedSellerApplicationResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: 'd1e2f3a4-b5c6-4d7e-8f9a-0b1c2d3e4f51',
    description: 'The application (UUID).',
  })
  id!: string;

  @ApiProperty({
    example: 'مؤسسة الواحة للأعلاف',
    description: 'The business name.',
  })
  businessName!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    example: '1010123456',
    description: 'The CR number; null when not given.',
  })
  crNumber!: string | null;

  @ApiProperty({ example: 'الخرج', description: 'The seller’s city.' })
  city!: string;

  @ApiProperty({
    type: [FeedTypeRefResponseDto],
    description: 'The feed types sold, by display order.',
  })
  types!: FeedTypeRefResponseDto[];

  @ApiProperty({
    type: String,
    format: 'uuid',
    nullable: true,
    example: '4b5c6d7e-8f9a-4b1c-9d2e-3f4a5b6c7d81',
    description:
      'The CR document (a `feed.seller-document` file); null when none.',
  })
  documentMediaId!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: null,
    description: 'The applicant’s note; null when none.',
  })
  notes!: string | null;

  @ApiProperty({
    enum: ['pending', 'approved', 'rejected'],
    example: 'rejected',
    description: '«قيد المراجعة» / «بائع معتمد» / «مرفوض».',
  })
  status!: 'pending' | 'approved' | 'rejected';

  @ApiProperty({
    type: String,
    nullable: true,
    enum: [
      'incomplete_info',
      'invalid_registration',
      'not_feed_business',
      'other',
    ],
    example: 'invalid_registration',
    description:
      'Why it was rejected (moderation.md §3.5); null unless `rejected`.',
  })
  rejectionReasonCode!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'رقم السجل لا يطابق اسم النشاط',
    description: 'The admin’s note to the applicant; null when none.',
  })
  rejectionNote!: string | null;

  @ApiProperty({
    format: 'date-time',
    example: '2026-12-25T08:00:00.000Z',
    description: 'When it was sent (UTC).',
  })
  createdAt!: string;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    example: '2026-12-25T11:30:00.000Z',
    description: 'When an admin decided (UTC); null while pending.',
  })
  decidedAt!: string | null;
}
