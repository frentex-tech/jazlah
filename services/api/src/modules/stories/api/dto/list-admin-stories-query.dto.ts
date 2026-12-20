import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';
import { PageQueryDto } from '@common/dto/page-query.dto';
import { STORY_AUTHOR_TYPES } from '../../domain/story-author-types.constants';
import { ADMIN_STORY_FILTERS } from '../../domain/admin-story-filters.constants';

/** Stories for admins, filtered. */
export class ListAdminStoriesQueryDto extends PageQueryDto {
  @ApiPropertyOptional({
    enum: ADMIN_STORY_FILTERS,
    example: 'pending',
    description:
      'Only stories in this state; `pending` is the review queue, `approved` the ones showing now, `expired` the approved ones past their end. Left out: every story.',
  })
  @IsOptional()
  @IsIn(ADMIN_STORY_FILTERS)
  status?: (typeof ADMIN_STORY_FILTERS)[number];

  @ApiPropertyOptional({
    enum: STORY_AUTHOR_TYPES,
    enumName: 'StoryAuthorType',
    example: 'vendor',
    description: 'Only stories of this kind of author. Left out: every author.',
  })
  @IsOptional()
  @IsIn(STORY_AUTHOR_TYPES)
  authorType?: (typeof STORY_AUTHOR_TYPES)[number];
}
