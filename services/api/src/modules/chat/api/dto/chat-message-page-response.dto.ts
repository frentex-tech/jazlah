import { ApiProperty } from '@nestjs/swagger';
import { ChatMessageResponseDto } from './chat-message-response.dto';

/** A page of messages: newest first (back-scroll) or oldest first (`after`). */
export class ChatMessagePageResponseDto {
  @ApiProperty({
    type: [ChatMessageResponseDto],
    description: 'The messages on this page.',
  })
  items!: ChatMessageResponseDto[];

  @ApiProperty({
    type: String,
    nullable: true,
    example: null,
    description:
      'Back-scroll: send as `cursor` for older messages; null on the last page and always with `after`.',
  })
  nextCursor!: string | null;
}
