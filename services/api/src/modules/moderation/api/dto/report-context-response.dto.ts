import { ApiProperty } from '@nestjs/swagger';
import type { FeedPostType } from '../../domain/feed-post-type.type';

/** The post a report is about (contract §5.4 `context`): the target, or the post a reported chat is about. */
export class ReportContextResponseDto {
  @ApiProperty({
    enum: ['feed_listing', 'feed_buy_request'],
    enumName: 'FeedPostType',
    example: 'feed_listing',
    description: 'A listing or a buy request.',
  })
  type!: FeedPostType;

  @ApiProperty({
    format: 'uuid',
    example: '9e0f1a2b-3c4d-4e5f-8a6b-7c8d9e0f1a2b',
    description: 'The post (UUID).',
  })
  id!: string;

  @ApiProperty({
    example: 'علف ماشية حلّاب',
    description:
      'Its title when the report was made: a listing’s title, or a buy request’s «مطلوب {quantity} {unit} {type}».',
  })
  title!: string;
}
