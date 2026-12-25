import { ApiProperty } from '@nestjs/swagger';

/** The newest message, for the list row. */
export class ConversationLastMessageResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: 'c3d4e5f6-0718-4a29-b3c4-d5e6f7a8b9c0',
    description: 'The message id.',
  })
  id!: string;

  @ApiProperty({
    enum: ['text', 'image'],
    enumName: 'ChatMessageType',
    example: 'text',
    description: 'Text or image.',
  })
  type!: 'text' | 'image';

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'السلام عليكم، هل البرسيم متوفر؟',
    description:
      'The text, or an image’s caption; null for an image without one (show «📷 صورة» / "📷 Photo").',
  })
  body!: string | null;

  @ApiProperty({ example: true, description: 'Whether the caller sent it.' })
  sentByMe!: boolean;

  @ApiProperty({
    format: 'date-time',
    example: '2026-12-27T09:14:05.120Z',
    description: 'When the server stored it (UTC).',
  })
  createdAt!: string;
}
