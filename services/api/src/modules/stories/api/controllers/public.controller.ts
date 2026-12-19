import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { IdParamDto } from '@common/dto/id-param.dto';
import { PageQueryDto } from '@common/dto/page-query.dto';
import { ErrorCode } from '@common/errors/error-code.enum';
import { toNextCursor } from '@common/pagination/to-next-cursor';
import { toPageRequest } from '@common/pagination/to-page-request';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { GetStorySettingsUseCase } from '../../application/get-story-settings.use-case';
import { ListPublicStoriesUseCase } from '../../application/list-public-stories.use-case';
import { ListStoryGroupsUseCase } from '../../application/list-story-groups.use-case';
import { RecordStoryViewUseCase } from '../../application/record-story-view.use-case';
import { PublicStoryPageResponseDto } from '../dto/public-story-page-response.dto';
import { StoryGroupsResponseDto } from '../dto/story-groups-response.dto';
import { StorySettingsResponseDto } from '../dto/story-settings-response.dto';
import { toStoryGroupResponse } from '../to-story-group-response';
import { toPublicStoryResponse } from '../to-public-story-response';

/** Stories for everyone: the live stories the home row and «قصص الاستلام» show, the stories bar, views and the rules. */
@ApiTags(API_TAGS.publicStories.name)
@Controller('public/stories')
export class PublicStoriesController {
  constructor(
    private readonly listPublicStoriesUseCase: ListPublicStoriesUseCase,
    private readonly listStoryGroupsUseCase: ListStoryGroupsUseCase,
    private readonly recordStoryViewUseCase: RecordStoryViewUseCase,
    private readonly getStorySettingsUseCase: GetStorySettingsUseCase,
  ) {}

  @Get('groups')
  @ApiOperation({
    operationId: 'publicListStoryGroups',
    summary: 'The stories bar',
    description:
      'Customer app, the home screen’s stories bar: every author with live stories (approved, not expired), Jazlah first, then by their newest story; each author’s stories oldest first, in play order. Vendors’ and Jazlah’s stories only while `features.vendorStories` is on. No sign-in needed.',
  })
  @ApiOkResponse({ type: StoryGroupsResponseDto, description: 'The authors.' })
  @ApiErrorResponses(ErrorCode.RATE_LIMITED, ErrorCode.SERVICE_UNAVAILABLE)
  async listGroups(): Promise<StoryGroupsResponseDto> {
    return {
      items: (await this.listStoryGroupsUseCase.execute()).map(
        toStoryGroupResponse,
      ),
    };
  }

  @Get('settings')
  @ApiOperation({
    operationId: 'publicGetStorySettings',
    summary: 'The stories rules',
    description:
      'Customer app and vendor dashboard, before posting: whether a new story waits for review (`pre`) or shows at once (`post`), and how long a story shows. No sign-in needed.',
  })
  @ApiOkResponse({ type: StorySettingsResponseDto, description: 'The rules.' })
  @ApiErrorResponses(ErrorCode.RATE_LIMITED, ErrorCode.SERVICE_UNAVAILABLE)
  getSettings(): Promise<StorySettingsResponseDto> {
    return this.getStorySettingsUseCase.execute();
  }

  @Post(':id/views')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    operationId: 'publicRecordStoryView',
    summary: 'Count a view',
    description:
      'Customer app, when a story is opened in the viewer: counts one view (every open counts). NOT_FOUND unless the story is live. No sign-in needed.',
  })
  @ApiNoContentResponse({ description: 'Counted.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.RATE_LIMITED,
    ErrorCode.SERVICE_UNAVAILABLE,
  )
  async recordView(@Param() params: IdParamDto): Promise<void> {
    await this.recordStoryViewUseCase.execute(params.id);
  }

  @Get()
  @ApiOperation({
    operationId: 'publicListStories',
    summary: 'The stories feed',
    description:
      'Customer app, the home screen’s stories row and «قصص الاستلام» (one card per story: the photo or video, the author’s name, the caption, the store): live stories only (approved and not expired), newest first, at most 50 a page; vendors’ and Jazlah’s only while `features.vendorStories` is on. No sign-in needed.',
  })
  @ApiOkResponse({
    type: PublicStoryPageResponseDto,
    description: 'One page of live stories.',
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
