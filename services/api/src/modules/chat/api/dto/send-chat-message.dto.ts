import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsIn, IsUUID, ValidateIf } from 'class-validator';
import { CharLength } from '@common/decorators/char-length.decorator';
import { toOptionalText } from '@common/dto/to-optional-text';

/** A message to send (chat.md §5.7). */
export class SendChatMessageDto {
  @ApiProperty({
    format: 'uuid',
    example: '1d0f6a3e-8b7c-4e21-9f3a-2b4c6d8e0f12',
    description:
      'A UUID the app makes per message; resend the same one on retry and the stored message answers (200).',
  })
  @IsUUID()
  clientMessageId!: string;

  @ApiProperty({
    enum: ['text', 'image'],
    enumName: 'ChatMessageType',
    example: 'text',
    description: 'Text or image.',
  })
  @IsIn(['text', 'image'])
  type!: 'text' | 'image';

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    minLength: 1,
    maxLength: 2000,
    example: 'السلام عليكم، هل البرسيم متوفر؟',
    description:
      'Trimmed. Text: required, 1 to 2,000 characters. Image: an optional caption up to 2,000; blank is none.',
  })
  @Transform(toOptionalText)
  @ValidateIf(
    (dto: SendChatMessageDto) =>
      dto.type === 'text' || (dto.body !== undefined && dto.body !== null),
  )
  @CharLength(1, 2000)
  body?: string | null;

  @ApiPropertyOptional({
    format: 'uuid',
    example: '0e1f2a3b-4c5d-4e6f-8a9b-0c1d2e3f4a5b',
    description:
      'Image only, required: the caller’s confirmed `chat.image` upload, not used by another message (VALIDATION_FAILED on `mediaId` otherwise). Ignored for text.',
  })
  @ValidateIf((dto: SendChatMessageDto) => dto.type === 'image')
  @IsUUID()
  mediaId?: string;
}
