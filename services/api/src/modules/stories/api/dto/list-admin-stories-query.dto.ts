import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';
import { PageQueryDto } from '@common/dto/page-query.dto';
import { STORY_STATUSES } from '../../domain/story-statuses.constants';

/** Stories for admins, filtered. */
export class ListAdminStoriesQueryDto extends PageQueryDto {
  @ApiPropertyOptional({
    enum: STORY_STATUSES,
    example: 'pending',
    description:
      'Only stories in this state; `pending` is the review queue. Left out: every story.',
  })
  @IsOptional()
  @IsIn(STORY_STATUSES)
  status?: (typeof STORY_STATUSES)[number];
}
