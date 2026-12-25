import { ApiProperty } from '@nestjs/swagger';

/** An image message’s file: a signed GET URL (chat.md §8). */
export class ChatMessageImageResponseDto {
  @ApiProperty({
    example:
      'https://storage.jazla-sa.com/jazla-private/chat/image/1d0f6a3e.webp?X-Amz-Expires=300&X-Amz-Signature=…',
    description:
      'Signed GET URL; past `expiresAt` (or on a 403) re-read `GET …/messages/:messageId`. Cache the image by message id, not by URL.',
  })
  url!: string;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    example: '2026-12-27T09:19:05.120Z',
    description: 'When the URL stops working.',
  })
  expiresAt!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'image/webp',
    description: 'The file’s type.',
  })
  contentType!: string | null;
}
