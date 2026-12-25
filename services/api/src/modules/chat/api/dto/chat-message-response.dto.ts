import { ApiProperty } from '@nestjs/swagger';
import { ChatMessageImageResponseDto } from './chat-message-image-response.dto';

/** A message (chat.md §3.2); also the `message` of the `chat.message` socket event. Sort by (createdAt, id). */
export class ChatMessageResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: 'c3d4e5f6-0718-4a29-b3c4-d5e6f7a8b9c0',
    description: 'The message id.',
  })
  id!: string;

  @ApiProperty({
    format: 'uuid',
    example: '6f1c0e2a-3b0d-4c1e-9a43-0c7b2f5d9e11',
    description: 'Its conversation.',
  })
  conversationId!: string;

  @ApiProperty({
    format: 'uuid',
    example: '1d0f6a3e-8b7c-4e21-9f3a-2b4c6d8e0f12',
    description:
      'The UUID the sender’s app gave; it swaps its optimistic bubble by it.',
  })
  clientMessageId!: string;

  @ApiProperty({
    format: 'uuid',
    example: '4e5f6a7b-8c9d-4e0f-a1b2-c3d4e5f6a7b8',
    description: 'Who sent it.',
  })
  senderId!: string;

  @ApiProperty({ example: true, description: 'Whether the caller sent it.' })
  sentByMe!: boolean;

  @ApiProperty({
    enum: ['text', 'image'],
    enumName: 'ChatMessageType',
    example: 'image',
    description: 'Text or image.',
  })
  type!: 'text' | 'image';

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'هذي صورة الحزمة',
    description:
      'The text (never null), or an image’s caption (null when none).',
  })
  body!: string | null;

  @ApiProperty({
    type: ChatMessageImageResponseDto,
    nullable: true,
    description: 'The image; null for text.',
  })
  image!: ChatMessageImageResponseDto | null;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    example: null,
    description:
      'When the recipient read it: on my message ✓✓ «تمت القراءة», null ✓ «تم الإرسال».',
  })
  readAt!: string | null;

  @ApiProperty({
    format: 'date-time',
    example: '2026-12-27T09:14:05.120Z',
    description: 'Set by the server; the sort order.',
  })
  createdAt!: string;
}
