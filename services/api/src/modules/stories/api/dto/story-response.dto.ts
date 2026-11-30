import { ApiProperty } from '@nestjs/swagger';
import { STORY_STATUSES } from '../../domain/story-statuses.constants';
import { PublicStoryResponseDto } from './public-story-response.dto';

/** A story with its review, as its customer and admins see it. */
export class StoryResponseDto extends PublicStoryResponseDto {
  @ApiProperty({
    enum: STORY_STATUSES,
    example: 'pending',
    description:
      '`pending` until an admin reviews it; `approved` shows in the public feed; `rejected` never does.',
  })
  status!: (typeof STORY_STATUSES)[number];

  @ApiProperty({
    type: String,
    nullable: true,
    format: 'uuid',
    example: '7f3a1c2e-1b2d-4c5e-8f90-1a2b3c4d5e6f',
    description:
      'The order it was posted for; null only for a demo story of the development seed.',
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
      'Why an admin rejected it, for the customer; null unless rejected.',
  })
  rejectionReason!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    format: 'date-time',
    example: '2026-11-30T10:00:00.000Z',
    description: 'When it was approved or rejected (UTC); null while pending.',
  })
  reviewedAt!: string | null;
}
