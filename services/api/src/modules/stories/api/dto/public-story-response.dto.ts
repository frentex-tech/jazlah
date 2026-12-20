import { ApiProperty } from '@nestjs/swagger';
import { STORY_AUTHOR_TYPES } from '../../domain/story-author-types.constants';
import { STORY_MEDIA_KINDS } from '../../domain/story-media-kinds.constants';
import { StoryLinkResponseDto } from './story-link-response.dto';
import { StoryVendorResponseDto } from './story-vendor-response.dto';

/** A live story (approved, not expired), as everyone sees it in the feed. */
export class PublicStoryResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '9d8c7b6a-5f4e-4d3c-b2a1-0f9e8d7c6b5a',
    description: 'The story’s id.',
  })
  id!: string;

  @ApiProperty({
    enum: STORY_MEDIA_KINDS,
    example: 'photo',
    description: '`photo` or `video` (MP4): how to show `mediaUrl`.',
  })
  mediaKind!: (typeof STORY_MEDIA_KINDS)[number];

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'https://cdn.example.com/stories/media/2026/11/9d8c.jpg',
    description:
      'The photo or video, at a stable URL; null only if the file is gone (skip the story).',
  })
  mediaUrl!: string | null;

  @ApiProperty({
    type: 'integer',
    nullable: true,
    example: 12000,
    description:
      'A video’s length in milliseconds (at most 30,000); null for a photo.',
  })
  durationMs!: number | null;

  @ApiProperty({
    enum: STORY_AUTHOR_TYPES,
    enumName: 'StoryAuthorType',
    example: 'customer',
    description:
      '`customer` (about an order), `vendor` (a store’s offers) or `platform` (Jazlah).',
  })
  authorType!: (typeof STORY_AUTHOR_TYPES)[number];

  @ApiProperty({
    example: 'خالد',
    description:
      'Who posted it: the customer’s first name, or the store’s name (Jazlah’s for `platform`).',
  })
  authorName!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'مفطح العزيمة وصل طازج وفي وقته',
    description: 'The caption; null for none.',
  })
  caption!: string | null;

  @ApiProperty({
    type: StoryLinkResponseDto,
    nullable: true,
    description: 'Where tapping the story leads; null for nowhere.',
  })
  link!: StoryLinkResponseDto | null;

  @ApiProperty({
    type: StoryVendorResponseDto,
    nullable: true,
    description:
      'The store: the order’s for a customer’s story, the poster’s for a vendor’s, Jazlah’s for `platform`. Null only if the store no longer exists.',
  })
  vendor!: StoryVendorResponseDto | null;

  @ApiProperty({
    format: 'date-time',
    example: '2026-11-30T09:15:00.000Z',
    description: 'When it was posted (UTC).',
  })
  createdAt!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    format: 'date-time',
    example: '2026-11-30T10:00:00.000Z',
    description: 'When it was published (UTC); null until approved.',
  })
  publishedAt!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    format: 'date-time',
    example: '2026-12-01T10:00:00.000Z',
    description:
      'When it leaves the feed (UTC): published + the visibility hours. Null exactly when `publishedAt` is.',
  })
  expiresAt!: string | null;
}
