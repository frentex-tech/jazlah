import { ApiProperty } from '@nestjs/swagger';
import { SignedFileResponseDto } from './signed-file-response.dto';

/** One message of a reported conversation (chat.md §9 message shape). */
export class TranscriptMessageResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '8a9b0c1d-2e3f-4a5b-9c6d-7e8f9a0b1c2d',
    description: 'The message (UUID).',
  })
  id!: string;

  @ApiProperty({
    format: 'uuid',
    example: '2b3c4d5e-6f70-4812-9a3b-4c5d6e7f8091',
    description: 'Who sent it: one of `participants` (UUID).',
  })
  senderId!: string;

  @ApiProperty({
    enum: ['text', 'image'],
    enumName: 'TranscriptMessageType',
    example: 'text',
    description: 'A text or an image message.',
  })
  type!: 'text' | 'image';

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'السعر 148.00 ﷼ للكيس',
    description: 'Its text; null for an image without one.',
  })
  body!: string | null;

  @ApiProperty({
    type: SignedFileResponseDto,
    nullable: true,
    description: 'The image as a short-lived signed URL; null for text.',
  })
  image!: SignedFileResponseDto | null;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    example: '2026-11-11T06:03:00.000Z',
    description: 'When the other side read it (UTC); null while unread.',
  })
  readAt!: string | null;

  @ApiProperty({
    format: 'date-time',
    example: '2026-11-11T06:02:00.000Z',
    description: 'When it was sent (UTC).',
  })
  createdAt!: string;
}
