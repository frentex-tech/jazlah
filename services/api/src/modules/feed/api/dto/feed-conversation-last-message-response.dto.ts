import { ApiProperty } from '@nestjs/swagger';

/** The newest message (chat.md §3.1 `lastMessage`). */
export class FeedConversationLastMessageResponseDto {
  @ApiProperty({
    format: 'uuid',
    description: 'The message id.',
    example: 'c3d4e5f6-0718-4a29-b3c4-d5e6f7a8b9c0',
  })
  id!: string;

  @ApiProperty({
    enum: ['text', 'image'],
    description: 'The message type.',
    example: 'text',
  })
  type!: 'text' | 'image';

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'The text, or an image’s caption (null without one).',
    example: 'السلام عليكم',
  })
  body!: string | null;

  @ApiProperty({ description: 'Whether the caller sent it.', example: true })
  sentByMe!: boolean;

  @ApiProperty({
    format: 'date-time',
    description: 'When it was sent (UTC).',
    example: '2026-12-27T09:14:05.120Z',
  })
  createdAt!: string;
}
