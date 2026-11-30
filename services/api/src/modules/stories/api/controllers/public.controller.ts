import { Controller, Get, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { PageQueryDto } from '@common/dto/page-query.dto';
import { ErrorCode } from '@common/errors/error-code.enum';
import { toNextCursor } from '@common/pagination/to-next-cursor';
import { toPageRequest } from '@common/pagination/to-page-request';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { ListPublicStoriesUseCase } from '../../application/list-public-stories.use-case';
import { PublicStoryPageResponseDto } from '../dto/public-story-page-response.dto';
import { toPublicStoryResponse } from '../to-public-story-response';

/** Pickup stories for everyone: the approved stories the home row and «قصص الاستلام» show. */
@ApiTags(API_TAGS.publicStories.name)
@Controller('public/stories')
export class PublicStoriesController {
  constructor(
    private readonly listPublicStoriesUseCase: ListPublicStoriesUseCase,
  ) {}

  @Get()
  @ApiOperation({
    operationId: 'publicListStories',
    summary: 'The stories feed',
    description:
      'Customer app, the home screen’s stories row and «قصص الاستلام» (one card per story: the photo or video, the customer’s first name, the caption, the store): approved stories only, newest first, at most 50 a page. No sign-in needed.',
  })
  @ApiOkResponse({
    type: PublicStoryPageResponseDto,
    description: 'One page of approved stories.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.RATE_LIMITED,
    ErrorCode.SERVICE_UNAVAILABLE,
  )
  async listStories(
    @Query() query: PageQueryDto,
  ): Promise<PublicStoryPageResponseDto> {
    const page = await this.listPublicStoriesUseCase.execute(
      toPageRequest(query),
    );
    return {
      items: page.items.map(toPublicStoryResponse),
      nextCursor: toNextCursor(page),
    };
  }
}
