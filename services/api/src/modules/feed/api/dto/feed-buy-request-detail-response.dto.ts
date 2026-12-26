import { ApiProperty } from '@nestjs/swagger';
import { FeedBuyRequestResponseDto } from './feed-buy-request-response.dto';

/** A buy request for a signed-in viewer (feed.md §3.6). */
export class FeedBuyRequestDetailResponseDto extends FeedBuyRequestResponseDto {
  @ApiProperty({ description: 'Whether the viewer posted it.', example: false })
  isMine!: boolean;

  @ApiProperty({
    description:
      'Whether to show «أرسل عرضك»: the viewer is an approved seller, not the owner, the request is open, and neither side blocked the other.',
    example: true,
  })
  canRespond!: boolean;

  @ApiProperty({
    description:
      'The viewer blocked the requester (chat); the client shows «إلغاء الحظر».',
    example: false,
  })
  blockedByMe!: boolean;

  @ApiProperty({
    description: 'The requester blocked the viewer (chat).',
    example: false,
  })
  blockedMe!: boolean;
}
