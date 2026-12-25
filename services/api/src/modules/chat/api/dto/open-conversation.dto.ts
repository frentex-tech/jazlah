import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsUUID } from 'class-validator';

/** Open a conversation about a feed listing or buy request (chat.md §5.1). */
export class OpenConversationDto {
  @ApiProperty({
    enum: ['feed_listing', 'feed_buy_request'],
    enumName: 'ConversationContextType',
    example: 'feed_listing',
    description:
      'What the conversation is about: a listing («تواصل مع البائع», the caller is the buyer) or a buy request (the caller is the responding seller).',
  })
  @IsIn(['feed_listing', 'feed_buy_request'])
  contextType!: 'feed_listing' | 'feed_buy_request';

  @ApiProperty({
    format: 'uuid',
    example: '2a7d4b8e-1f3c-4a9b-8e2d-5c6f7a8b9c0d',
    description: 'The listing’s or buy request’s id.',
  })
  @IsUUID()
  contextId!: string;
}
