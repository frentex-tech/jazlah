import { ApiProperty } from '@nestjs/swagger';
import { POST_ACTIONS } from '../../domain/post-actions.constants';
import type { PostAction } from '../../domain/post-action.type';
import { AdminFeedBuyRequestResponseDto } from './admin-feed-buy-request-response.dto';
import { ModerationUserResponseDto } from './moderation-user-response.dto';
import { PostReportResponseDto } from './post-report-response.dto';

/** A buy request's admin detail (contract §5.3): the list item with `removedBy`, `reports` and `allowedActions`. */
export class AdminFeedBuyRequestDetailResponseDto extends AdminFeedBuyRequestResponseDto {
  @ApiProperty({
    type: ModerationUserResponseDto,
    nullable: true,
    description: 'The staff member who removed it; null unless removed.',
  })
  removedBy!: ModerationUserResponseDto | null;

  @ApiProperty({
    type: [PostReportResponseDto],
    description:
      'Its newest 20 reports, conversation reports about it included.',
  })
  reports!: PostReportResponseDto[];

  @ApiProperty({
    enum: POST_ACTIONS,
    enumName: 'FeedPostAction',
    isArray: true,
    example: ['remove'],
    description:
      'What may be done now: `restore` while removed, else `remove`.',
  })
  allowedActions!: PostAction[];
}
