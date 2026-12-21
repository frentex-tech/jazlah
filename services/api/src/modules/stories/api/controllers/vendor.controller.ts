import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { AuthenticatedUser } from '@common/auth/authenticated-user.type';
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { BEARER_AUTH_SCHEME } from '@common/decorators/bearer-auth.constants';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { VENDOR_AUTH_ERRORS } from '@common/decorators/vendor-auth-errors.constants';
import { PageQueryDto } from '@common/dto/page-query.dto';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { toNextCursor } from '@common/pagination/to-next-cursor';
import { toPageRequest } from '@common/pagination/to-page-request';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { RequireFeature } from '@modules/settings';
import { CreateVendorStoryUseCase } from '../../application/create-vendor-story.use-case';
import { ListVendorStoriesUseCase } from '../../application/list-vendor-stories.use-case';
import { CreateOfferStoryDto } from '../dto/create-offer-story.dto';
import { StoryPageResponseDto } from '../dto/story-page-response.dto';
import { StoryResponseDto } from '../dto/story-response.dto';
import { toStoryResponse } from '../to-story-response';

function vendorOf(user: AuthenticatedUser): string {
  if (user.organisationId === null) throw new AppError(ErrorCode.FORBIDDEN);
  return user.organisationId;
}

/** A store's stories about its offers (FR-STR-02). Behind the `vendorStories` flag. */
@ApiTags(API_TAGS.vendorStories.name)
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@RequireFeature('vendorStories')
@Controller('vendor/stories')
export class VendorStoriesController {
  constructor(
    private readonly createVendorStoryUseCase: CreateVendorStoryUseCase,
    private readonly listVendorStoriesUseCase: ListVendorStoriesUseCase,
  ) {}

  @Post()
  @ApiOperation({
    operationId: 'vendorCreateStory',
    summary: 'Post a story',
    description:
      'Vendor dashboard, «قصة جديدة»: a photo or a video (at most 30 s) uploaded first as `stories.media` (`POST /v1/vendor/media/uploads`, upload, confirm), shown under the store’s name, optionally leading to one of its products or its store. Under pre-moderation it is `pending` until an admin approves it; under post-moderation it shows at once (`GET /v1/public/stories/settings`). MEDIA_NOT_FOUND, MEDIA_NOT_READY for the file, STORY_MEDIA_IN_USE when it already backs one of the store’s pending or showing stories; VALIDATION_FAILED `link.id` for a product that is not its own and published.',
  })
  @ApiCreatedResponse({
    type: StoryResponseDto,
    description: 'The story, pending or approved.',
  })
  @ApiErrorResponses(
    ...VENDOR_AUTH_ERRORS,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.MEDIA_NOT_FOUND,
    ErrorCode.MEDIA_NOT_READY,
    ErrorCode.STORY_MEDIA_IN_USE,
    ErrorCode.SERVICE_UNAVAILABLE,
  )
  async createStory(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: CreateOfferStoryDto,
  ): Promise<StoryResponseDto> {
    return toStoryResponse(
      await this.createVendorStoryUseCase.execute(vendorOf(user), {
        userId: user.userId,
        mediaId: body.mediaId,
        caption: body.caption ?? null,
        link: body.link ?? null,
      }),
    );
  }

  @Get()
  @ApiOperation({
    operationId: 'vendorListStories',
    summary: 'The store’s stories',
    description:
      'Vendor dashboard, «قصصي»: the store’s own stories in every state, newest first, with their views and any rejection or hiding reason.',
  })
  @ApiOkResponse({
    type: StoryPageResponseDto,
    description: 'One page of the store’s stories.',
  })
  @ApiErrorResponses(
    ...VENDOR_AUTH_ERRORS,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.SERVICE_UNAVAILABLE,
  )
  async listStories(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: PageQueryDto,
  ): Promise<StoryPageResponseDto> {
    const page = await this.listVendorStoriesUseCase.execute(
      vendorOf(user),
      toPageRequest(query),
    );
    return {
      items: page.items.map(toStoryResponse),
      nextCursor: toNextCursor(page),
    };
  }
}
