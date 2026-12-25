import { ApiProperty } from '@nestjs/swagger';

/** The chat tab badge (chat.md §5.4). */
export class ChatUnreadResponseDto {
  @ApiProperty({
    example: 2,
    description: 'Conversations with at least one unread message.',
  })
  conversations!: number;

  @ApiProperty({ example: 5, description: 'Their unread messages, in total.' })
  messages!: number;
}
