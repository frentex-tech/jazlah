import { ApiProperty } from '@nestjs/swagger';
import { ConversationResponseDto } from './conversation-response.dto';

/** One page of the caller’s conversations, newest message first. */
export class ConversationPageResponseDto {
  @ApiProperty({
    type: [ConversationResponseDto],
    description: 'The conversations on this page.',
  })
  items!: ConversationResponseDto[];

  @ApiProperty({
    type: String,
    nullable: true,
    example: null,
    description: 'Send as `cursor` for the next page; null on the last.',
  })
  nextCursor!: string | null;
}
