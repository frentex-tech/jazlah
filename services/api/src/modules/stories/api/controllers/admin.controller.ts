import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Ip,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { RequirePermission } from '@common/decorators/require-permission.decorator';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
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
import { RequireFeature } from '@modules/settings';
import { ApproveStoryUseCase } from '../../application/approve-story.use-case';
import { CountStoriesUseCase } from '../../application/count-stories.use-case';
import { CreatePlatformStoryUseCase } from '../../application/create-platform-story.use-case';
import { GetStorySettingsUseCase } from '../../application/get-story-settings.use-case';
import { HideStoryUseCase } from '../../application/hide-story.use-case';
import { UpdateStorySettingsUseCase } from '../../application/update-story-settings.use-case';
import { ListAdminStoriesUseCase } from '../../application/list-admin-stories.use-case';
import { RejectStoryUseCase } from '../../application/reject-story.use-case';
import { CreateOfferStoryDto } from '../dto/create-offer-story.dto';
import { ListAdminStoriesQueryDto } from '../dto/list-admin-stories-query.dto';
import { StoryCountsResponseDto } from '../dto/story-counts-response.dto';
import { StorySettingsResponseDto } from '../dto/story-settings-response.dto';
import { UpdateStorySettingsDto } from '../dto/update-story-settings.dto';
import { StoryPageResponseDto } from '../dto/story-page-response.dto';
import { StoryResponseDto } from '../dto/story-response.dto';
import { toStoryResponse } from '../to-story-response';

/** Stories (FR-STR-02, FR-STR-03): the admin dashboard's review queue, approve, reject and hide, Jazlah's own stories and the rules; every decision is audited. */
@ApiTags(API_TAGS.adminStories.name)
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@Controller('admin/stories')
@RequirePermission('stories')
export class AdminStoriesController {
  constructor(
    private readonly listAdminStoriesUseCase: ListAdminStoriesUseCase,
    private readonly approveStoryUseCase: ApproveStoryUseCase,
    private readonly rejectStoryUseCase: RejectStoryUseCase,
    private readonly hideStoryUseCase: HideStoryUseCase,
    private readonly createPlatformStoryUseCase: CreatePlatformStoryUseCase,
    private readonly countStoriesUseCase: CountStoriesUseCase,
    private readonly getStorySettingsUseCase: GetStorySettingsUseCase,
    private readonly updateStorySettingsUseCase: UpdateStorySettingsUseCase,
  ) {}

  @Post()
  @RequireFeature('vendorStories')
  @ApiOperation({
    operationId: 'adminCreateStory',
    summary: 'Post a Jazlah story',
    description:
      'Admin dashboard, «قصة جديدة من جزلة»: a photo or a video (at most 30 s) uploaded first as `stories.media` (`POST /v1/admin/media/uploads`, upload, confirm), shown under Jazlah’s name at once (no review), optionally leading to any published product or store. Audited. MEDIA_NOT_FOUND, MEDIA_NOT_READY for the file; VALIDATION_FAILED `link.id`; FEATURE_DISABLED while `features.vendorStories` is off.',
  })
  @ApiCreatedResponse({
    type: StoryResponseDto,
    description: 'The story, approved.',
  })
  @ApiErrorResponses(
    ...ADMIN_AUTH_ERRORS,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.MEDIA_NOT_FOUND,
    ErrorCode.MEDIA_NOT_READY,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
  )
  async createStory(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: CreateOfferStoryDto,
  ): Promise<StoryResponseDto> {
    return toStoryResponse(
      await this.createPlatformStoryUseCase.execute({
        userId: user.userId,
        mediaId: body.mediaId,
        caption: body.caption ?? null,
        link: body.link ?? null,
      }),
    );
  }

  @Get('counts')
  @ApiOperation({
    operationId: 'adminCountStories',
    summary: 'Stories by state, and the review stats',
    description:
      'Admin dashboard, the review tabs’ counts and the stats row: published this Riyadh week, and the last 30 days’ average review time and points given.',
  })
  @ApiOkResponse({ type: StoryCountsResponseDto, description: 'The counts.' })
  @ApiErrorResponses(...ADMIN_AUTH_ERRORS, ErrorCode.SERVICE_UNAVAILABLE)
  async countStories(): Promise<StoryCountsResponseDto> {
    return this.countStoriesUseCase.execute();
  }

  @Get('settings')
  @ApiOperation({
    operationId: 'adminGetStorySettings',
    summary: 'The stories rules',
    description:
      'Admin dashboard, «إعدادات القصص»: the review mode and how long a story shows.',
  })
  @ApiOkResponse({ type: StorySettingsResponseDto, description: 'The rules.' })
  @ApiErrorResponses(...ADMIN_AUTH_ERRORS, ErrorCode.SERVICE_UNAVAILABLE)
  getSettings(): Promise<StorySettingsResponseDto> {
    return this.getStorySettingsUseCase.execute();
  }

  @Put('settings')
  @ApiOperation({
    operationId: 'adminUpdateStorySettings',
    summary: 'Save the stories rules',
    description:
      'Admin dashboard, «إعدادات القصص» → save: both rules, audited. They apply to stories posted or approved from now; published stories keep their expiry.',
  })
  @ApiOkResponse({
    type: StorySettingsResponseDto,
    description: 'The rules, saved.',
  })
  @ApiErrorResponses(
    ...ADMIN_AUTH_ERRORS,
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
  )
  updateSettings(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: UpdateStorySettingsDto,
    @Ip() ip: string,
  ): Promise<StorySettingsResponseDto> {
    return this.updateStorySettingsUseCase.execute(
      { moderation: body.moderation, visibilityHours: body.visibilityHours },
      user.userId,
      ip,
    );
  }

  @Get()
  @ApiOperation({
    operationId: 'adminListStories',
    summary: 'Stories',
    description:
      'Admin dashboard, «مراجعة القصص»: stories newest first; `status=pending` is the review queue, `approved` the published (live or expired), `rejected` the refused, `hidden` the taken down; `authorType` keeps one kind of author.',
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
      {
        status: query.status,
        authorTypes:
          query.authorType === undefined ? undefined : [query.authorType],
      },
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
      'Admin dashboard, «نشر»: the pending story shows in the public feed from now for the visibility hours; a customer’s story earns the story bonus (loyalty settings, while `features.loyalty` is on). NOT_FOUND; STORY_ALREADY_REVIEWED unless pending.',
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
    @Ip() ip: string,
  ): Promise<StoryResponseDto> {
    return toStoryResponse(
      await this.approveStoryUseCase.execute(params.id, user.userId, ip),
    );
  }

  @Post(':id/reject')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'adminRejectStory',
    summary: 'Reject a story',
    description:
      'Admin dashboard, «رفض»: the pending story never shows in the feed; the reason is shown to its author. NOT_FOUND; STORY_ALREADY_REVIEWED unless pending (hide a published one instead).',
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
    @Ip() ip: string,
  ): Promise<StoryResponseDto> {
    return toStoryResponse(
      await this.rejectStoryUseCase.execute(
        params.id,
        body.reason,
        user.userId,
        ip,
      ),
    );
  }

  @Post(':id/hide')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'adminHideStory',
    summary: 'Hide a published story',
    description:
      'Admin dashboard, «إخفاء»: an approved story leaves the feed at once (post-moderation’s take-down); the reason is shown to its author. Audited. NOT_FOUND; STORY_NOT_PUBLISHED unless approved.',
  })
  @ApiOkResponse({
    type: StoryResponseDto,
    description: 'The story, hidden.',
  })
  @ApiErrorResponses(
    ...ADMIN_AUTH_ERRORS,
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.STORY_NOT_PUBLISHED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
  )
  async hideStory(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @Body() body: ReasonDto,
    @Ip() ip: string,
  ): Promise<StoryResponseDto> {
    return toStoryResponse(
      await this.hideStoryUseCase.execute(
        params.id,
        body.reason,
        user.userId,
        ip,
      ),
    );
  }
}
