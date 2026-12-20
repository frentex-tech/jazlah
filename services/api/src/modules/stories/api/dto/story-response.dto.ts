import { ApiProperty } from '@nestjs/swagger';
import { STORY_STATUSES } from '../../domain/story-statuses.constants';
import { PublicStoryResponseDto } from './public-story-response.dto';

/** A story with its review, as its author and admins see it. */
export class StoryResponseDto extends PublicStoryResponseDto {
  @ApiProperty({
    enum: STORY_STATUSES,
    example: 'pending',
    description:
      '`pending` until an admin reviews it (pre-moderation); `approved` shows in the public feed until `expiresAt`; `rejected` never does; `hidden` was approved, then taken down by an admin.',
  })
  status!: (typeof STORY_STATUSES)[number];

  @ApiProperty({
    example: false,
    description:
      'True for an `approved` story past its `expiresAt`: it no longer shows in the feed (show it as expired).',
  })
  isExpired!: boolean;

  @ApiProperty({
    type: String,
    nullable: true,
    format: 'uuid',
    example: '7f3a1c2e-1b2d-4c5e-8f90-1a2b3c4d5e6f',
    description:
      'The order it was posted for; null for a vendor’s or Jazlah’s story, and for a demo story of the development seed.',
  })
  orderId!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'JZ-261130-0012',
    description: 'That order’s number; null exactly when `orderId` is.',
  })
  orderNumber!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'الصورة غير واضحة',
    description:
      'Why an admin rejected or hid it, for its author; null unless `rejected` or `hidden`.',
  })
  rejectionReason!: string | null;

  @ApiProperty({
    type: 'integer',
    minimum: 0,
    example: 128,
    description: 'How often the feed opened it.',
  })
  viewCount!: number;

  @ApiProperty({
    type: String,
    nullable: true,
    format: 'date-time',
    example: '2026-11-30T10:00:00.000Z',
    description:
      'When an admin last approved, rejected or hid it (UTC); null while pending, and for a story published at once without an admin.',
  })
  reviewedAt!: string | null;
}
