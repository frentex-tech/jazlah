import { ApiProperty } from '@nestjs/swagger';
import { ConversationContextResponseDto } from './conversation-context-response.dto';
import { ConversationCounterpartResponseDto } from './conversation-counterpart-response.dto';
import { ConversationLastMessageResponseDto } from './conversation-last-message-response.dto';

/**
 * A conversation as the caller sees it (chat.md §3.1): the list, the detail, open and read
 * all answer it, so an action's body equals the next GET.
 */
export class ConversationResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '6f1c0e2a-3b0d-4c1e-9a43-0c7b2f5d9e11',
    description: 'The conversation id.',
  })
  id!: string;

  @ApiProperty({
    type: ConversationContextResponseDto,
    description: 'The listing’s or request’s card.',
  })
  context!: ConversationContextResponseDto;

  @ApiProperty({
    enum: ['buyer', 'seller'],
    enumName: 'ChatRole',
    example: 'buyer',
    description: 'The caller’s side.',
  })
  myRole!: 'buyer' | 'seller';

  @ApiProperty({
    type: ConversationCounterpartResponseDto,
    description: 'The other participant.',
  })
  counterpart!: ConversationCounterpartResponseDto;

  @ApiProperty({
    type: ConversationLastMessageResponseDto,
    nullable: true,
    description: 'The newest message; null before the first.',
  })
  lastMessage!: ConversationLastMessageResponseDto | null;

  @ApiProperty({
    example: 0,
    description: 'The other user’s messages the caller has not read.',
  })
  unreadCount!: number;

  @ApiProperty({
    type: String,
    nullable: true,
    format: 'uuid',
    example: 'c3d4e5f6-0718-4a29-b3c4-d5e6f7a8b9c0',
    description:
      'The caller’s newest message the other user has read: ✓✓ on every message of the caller at or before it by (createdAt, id); null for none.',
  })
  counterpartReadUpToMessageId!: string | null;

  @ApiProperty({
    example: false,
    description: 'The caller blocked the other user.',
  })
  blockedByMe!: boolean;

  @ApiProperty({
    example: false,
    description: 'The other user blocked the caller.',
  })
  blockedMe!: boolean;

  @ApiProperty({
    example: true,
    description:
      'Whether the composer shows: true only while `readOnlyReason` is null.',
  })
  canSend!: boolean;

  @ApiProperty({
    enum: [
      'blocked_by_me',
      'feed_banned',
      'blocked_me',
      'counterpart_deactivated',
      'context_unavailable',
    ],
    enumName: 'ConversationReadOnlyReason',
    nullable: true,
    example: null,
    description:
      'Why the caller can’t send (chat.md §2.1), the first of this order; null when they can.',
  })
  readOnlyReason!:
    | 'blocked_by_me'
    | 'feed_banned'
    | 'blocked_me'
    | 'counterpart_deactivated'
    | 'context_unavailable'
    | null;

  @ApiProperty({
    format: 'date-time',
    example: '2026-12-27T09:14:05.120Z',
    description:
      'The last message time, or `createdAt` before any; the list sorts on it.',
  })
  lastMessageAt!: string;

  @ApiProperty({
    format: 'date-time',
    example: '2026-12-27T09:13:40.002Z',
    description: 'When the conversation was opened (UTC).',
  })
  createdAt!: string;
}
