import { ApiProperty } from '@nestjs/swagger';
import { FeedConversationContextResponseDto } from './feed-conversation-context-response.dto';
import { FeedConversationCounterpartResponseDto } from './feed-conversation-counterpart-response.dto';
import { FeedConversationLastMessageResponseDto } from './feed-conversation-last-message-response.dto';

/**
 * Chat's conversation (`ConversationResponseDto`, chat.md §3.1), as respond answers it.
 * Declared here until chat (#155) exports its own; chat.md is the source of truth.
 */
export class FeedConversationResponseDto {
  @ApiProperty({
    format: 'uuid',
    description: 'The conversation id.',
    example: '6f1c0e2a-3b0d-4c1e-9a43-0c7b2f5d9e11',
  })
  id!: string;

  @ApiProperty({
    type: FeedConversationContextResponseDto,
    description: 'The context card.',
  })
  context!: FeedConversationContextResponseDto;

  @ApiProperty({
    enum: ['buyer', 'seller'],
    description: 'The caller’s side.',
    example: 'seller',
  })
  myRole!: 'buyer' | 'seller';

  @ApiProperty({
    type: FeedConversationCounterpartResponseDto,
    description: 'The other participant.',
  })
  counterpart!: FeedConversationCounterpartResponseDto;

  @ApiProperty({
    type: FeedConversationLastMessageResponseDto,
    nullable: true,
    description: 'Null before the first message.',
  })
  lastMessage!: FeedConversationLastMessageResponseDto | null;

  @ApiProperty({
    description: 'The other user’s unread messages.',
    example: 0,
  })
  unreadCount!: number;

  @ApiProperty({
    type: String,
    nullable: true,
    format: 'uuid',
    description: 'My newest message the other user has read, or null.',
    example: null,
  })
  counterpartReadUpToMessageId!: string | null;

  @ApiProperty({ description: 'I blocked the other user.', example: false })
  blockedByMe!: boolean;

  @ApiProperty({ description: 'The other user blocked me.', example: false })
  blockedMe!: boolean;

  @ApiProperty({ description: 'Whether the composer is shown.', example: true })
  canSend!: boolean;

  @ApiProperty({
    type: String,
    nullable: true,
    enum: [
      'blocked_by_me',
      'blocked_me',
      'context_unavailable',
      'counterpart_deactivated',
    ],
    description:
      'Why the conversation is read-only (chat.md §2.1); null when it is not.',
    example: null,
  })
  readOnlyReason!:
    | 'blocked_by_me'
    | 'blocked_me'
    | 'context_unavailable'
    | 'counterpart_deactivated'
    | null;

  @ApiProperty({
    format: 'date-time',
    description: 'The last message time, or `createdAt` before any.',
    example: '2026-12-27T09:13:40.002Z',
  })
  lastMessageAt!: string;

  @ApiProperty({
    format: 'date-time',
    description: 'When the conversation was opened (UTC).',
    example: '2026-12-27T09:13:40.002Z',
  })
  createdAt!: string;
}
