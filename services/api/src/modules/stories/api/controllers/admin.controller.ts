import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { RequirePermission } from '@common/decorators/require-permission.decorator';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { AuthenticatedUser } from '@common/auth/authenticated-user.type';
import { ADMIN_AUTH_ERRORS } from '@common/decorators/admin-auth-errors.constants';
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { BEARER_AUTH_SCHEME } from '@common/decorators/bearer-auth.constants';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { IdParamDto } from '@common/dto/id-param.dto';
import { ReasonDto } from '@common/dto/reason.dto';
import { ErrorCode } from '@common/errors/error-code.enum';
import { toNextCursor } from '@common/pagination/to-next-cursor';
import { toPageRequest } from '@common/pagination/to-page-request';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { ApproveStoryUseCase } from '../../application/approve-story.use-case';
import { ListAdminStoriesUseCase } from '../../application/list-admin-stories.use-case';
import { RejectStoryUseCase } from '../../application/reject-story.use-case';
import { ListAdminStoriesQueryDto } from '../dto/list-admin-stories-query.dto';
import { StoryPageResponseDto } from '../dto/story-page-response.dto';
import { StoryResponseDto } from '../dto/story-response.dto';
import { toStoryResponse } from '../to-story-response';

/** Pickup stories (FR-STR-03): the admin dashboard's review queue, approve and reject; every review is audited. */
@ApiTags(API_TAGS.adminStories.name)
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@Controller('admin/stories')
@RequirePermission('stories')
export class AdminStoriesController {
  constructor(
    private readonly listAdminStoriesUseCase: ListAdminStoriesUseCase,
    private readonly approveStoryUseCase: ApproveStoryUseCase,
    private readonly rejectStoryUseCase: RejectStoryUseCase,
  ) {}

  @Get()
  @ApiOperation({
    operationId: 'adminListStories',
    summary: 'Stories',
    description:
      'Admin dashboard, «مراجعة القصص»: stories newest first; `status=pending` is the review queue, `approved` the published, `rejected` the refused.',
  })
  @ApiOkResponse({
    type: StoryPageResponseDto,
    description: 'One page of stories.',
  })
  @ApiErrorResponses(
    ...ADMIN_AUTH_ERRORS,
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.SERVICE_UNAVAILABLE,
  )
  async listStories(
    @Query() query: ListAdminStoriesQueryDto,
  ): Promise<StoryPageResponseDto> {
    const page = await this.listAdminStoriesUseCase.execute(
      query.status,
      toPageRequest(query),
    );
    return {
      items: page.items.map(toStoryResponse),
      nextCursor: toNextCursor(page),
    };
  }

  @Post(':id/approve')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'adminApproveStory',
    summary: 'Approve a story',
    description:
      'Admin dashboard, «نشر»: the pending story shows in the public feed from now. NOT_FOUND; STORY_ALREADY_REVIEWED once approved or rejected.',
  })
  @ApiOkResponse({
    type: StoryResponseDto,
    description: 'The story, approved.',
  })
  @ApiErrorResponses(
    ...ADMIN_AUTH_ERRORS,
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.STORY_ALREADY_REVIEWED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
  )
  async approveStory(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
  ): Promise<StoryResponseDto> {
    return toStoryResponse(
      await this.approveStoryUseCase.execute(params.id, user.userId),
    );
  }

  @Post(':id/reject')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'adminRejectStory',
    summary: 'Reject a story',
    description:
      'Admin dashboard, «رفض»: the pending story never shows in the feed; the reason is shown to the customer. NOT_FOUND; STORY_ALREADY_REVIEWED once approved or rejected.',
  })
  @ApiOkResponse({
    type: StoryResponseDto,
    description: 'The story, rejected.',
  })
  @ApiErrorResponses(
    ...ADMIN_AUTH_ERRORS,
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.STORY_ALREADY_REVIEWED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
  )
  async rejectStory(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @Body() body: ReasonDto,
  ): Promise<StoryResponseDto> {
    return toStoryResponse(
      await this.rejectStoryUseCase.execute(
        params.id,
        body.reason,
        user.userId,
      ),
    );
  }
}
