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
import { CUSTOMER_AUTH_ERRORS } from '@common/decorators/customer-auth-errors.constants';
import { PageQueryDto } from '@common/dto/page-query.dto';
import { ErrorCode } from '@common/errors/error-code.enum';
import { toNextCursor } from '@common/pagination/to-next-cursor';
import { toPageRequest } from '@common/pagination/to-page-request';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { CreateStoryUseCase } from '../../application/create-story.use-case';
import { ListCustomerStoriesUseCase } from '../../application/list-customer-stories.use-case';
import { CreateStoryDto } from '../dto/create-story.dto';
import { StoryPageResponseDto } from '../dto/story-page-response.dto';
import { StoryResponseDto } from '../dto/story-response.dto';
import { toStoryResponse } from '../to-story-response';

/** Pickup stories (FR-STR-01): the customer posts one per received order and sees their own, with the review outcome. */
@ApiTags(API_TAGS.customerStories.name)
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@Controller('customer/stories')
export class CustomerStoriesController {
  constructor(
    private readonly createStoryUseCase: CreateStoryUseCase,
    private readonly listCustomerStoriesUseCase: ListCustomerStoriesUseCase,
  ) {}

  @Post()
  @ApiOperation({
    operationId: 'customerCreateStory',
    summary: 'Post a pickup story',
    description:
      'Customer app, «تصوير القصة» then «انشر قصتك»: a photo or MP4 video of an order the customer received, uploaded first as `stories.media` (`POST /v1/customer/media/uploads`, upload, confirm). Under pre-moderation (the default) the story is `pending` until an admin approves it; under post-moderation it is `approved` at once (`GET /v1/public/stories/settings`). Once approved it shows in the public feed for the visibility hours and earns the story bonus. A video is at most 30 s (refused when the upload is confirmed). NOT_FOUND for an order not the customer’s; STORY_ORDER_NOT_DELIVERED before delivered or collected; STORY_ALREADY_EXISTS for a second story of the order; MEDIA_NOT_FOUND, MEDIA_NOT_READY for the file.',
  })
  @ApiCreatedResponse({
    type: StoryResponseDto,
    description: 'The story, pending review or approved.',
  })
  @ApiErrorResponses(
    ...CUSTOMER_AUTH_ERRORS,
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.STORY_ORDER_NOT_DELIVERED,
    ErrorCode.STORY_ALREADY_EXISTS,
    ErrorCode.MEDIA_NOT_FOUND,
    ErrorCode.MEDIA_NOT_READY,
    ErrorCode.SERVICE_UNAVAILABLE,
  )
  async createStory(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: CreateStoryDto,
  ): Promise<StoryResponseDto> {
    return toStoryResponse(
      await this.createStoryUseCase.execute({
        userId: user.userId,
        orderId: body.orderId,
        mediaId: body.mediaId,
        caption: body.caption ?? null,
      }),
    );
  }

  @Get()
  @ApiOperation({
    operationId: 'customerListStories',
    summary: 'My stories',
    description:
      'Customer app: the customer’s own stories in every state, newest first, with the rejection reason of a rejected one.',
  })
  @ApiOkResponse({
    type: StoryPageResponseDto,
    description: 'One page of the customer’s stories.',
  })
  @ApiErrorResponses(
    ...CUSTOMER_AUTH_ERRORS,
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.SERVICE_UNAVAILABLE,
  )
  async listStories(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: PageQueryDto,
  ): Promise<StoryPageResponseDto> {
    const page = await this.listCustomerStoriesUseCase.execute(
      user.userId,
      toPageRequest(query),
    );
    return {
      items: page.items.map(toStoryResponse),
      nextCursor: toNextCursor(page),
    };
  }
}
