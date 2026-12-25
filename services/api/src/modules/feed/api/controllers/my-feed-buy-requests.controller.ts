import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiHeader,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { Response } from 'express';
import type { AuthenticatedUser } from '@common/auth/authenticated-user.type';
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { BEARER_AUTH_SCHEME } from '@common/decorators/bearer-auth.constants';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { CUSTOMER_AUTH_ERRORS } from '@common/decorators/customer-auth-errors.constants';
import { IdempotencyKey } from '@common/decorators/idempotency-key.decorator';
import { IdParamDto } from '@common/dto/id-param.dto';
import { ErrorCode } from '@common/errors/error-code.enum';
import { toNextCursor } from '@common/pagination/to-next-cursor';
import { toPageRequest } from '@common/pagination/to-page-request';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { RequireFeature } from '@modules/settings';
import { CloseMyFeedBuyRequestUseCase } from '../../application/close-my-feed-buy-request.use-case';
import { CreateMyFeedBuyRequestUseCase } from '../../application/create-my-feed-buy-request.use-case';
import { GetMyFeedBuyRequestUseCase } from '../../application/get-my-feed-buy-request.use-case';
import { ListMyFeedBuyRequestsUseCase } from '../../application/list-my-feed-buy-requests.use-case';
import { UpdateMyFeedBuyRequestUseCase } from '../../application/update-my-feed-buy-request.use-case';
import { CreateFeedBuyRequestDto } from '../dto/create-feed-buy-request.dto';
import { ListMyFeedBuyRequestsQueryDto } from '../dto/list-my-feed-buy-requests-query.dto';
import { MyFeedBuyRequestPageResponseDto } from '../dto/my-feed-buy-request-page-response.dto';
import { MyFeedBuyRequestResponseDto } from '../dto/my-feed-buy-request-response.dto';
import { UpdateFeedBuyRequestDto } from '../dto/update-feed-buy-request.dto';
import { toFeedBuyRequestChanges } from '../to-feed-buy-request-changes';
import { toFeedBuyRequestFields } from '../to-feed-buy-request-fields';
import { toMyFeedBuyRequestResponse } from '../to-my-feed-buy-request-response';

/** The errors of reading one of my requests. */
const READ_ERRORS = [
  ErrorCode.VALIDATION_FAILED,
  ErrorCode.NOT_FOUND,
  ErrorCode.FEATURE_DISABLED,
  ErrorCode.SERVICE_UNAVAILABLE,
  ...CUSTOMER_AUTH_ERRORS,
] as const;

/**
 * «طلباتي»: a customer's own buy requests (feed.md §4.5), behind the `feed` flag. Any
 * signed-in customer may post; another customer's request is NOT_FOUND. Every answer is
 * the next GET's body.
 */
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@ApiTags(API_TAGS.customerFeed.name)
@RequireFeature('feed')
@Controller('customer/feed/my/buy-requests')
export class MyFeedBuyRequestsController {
  constructor(
    private readonly createRequest: CreateMyFeedBuyRequestUseCase,
    private readonly listRequests: ListMyFeedBuyRequestsUseCase,
    private readonly getRequest: GetMyFeedBuyRequestUseCase,
    private readonly updateRequest: UpdateMyFeedBuyRequestUseCase,
    private readonly closeRequest: CloseMyFeedBuyRequestUseCase,
  ) {}

  @Post()
  @ApiOperation({
    operationId: 'customerCreateFeedBuyRequest',
    summary: 'Post a buy request',
    description:
      'Customer app, «اطلب علف»: a new `open` request on the board, expiring at the earlier of the end of `neededBy` (23:59:59 Riyadh) and `buyRequestDays` after now. VALIDATION_FAILED also for a weight on ton or kg (`unitWeightKg`, `onlyForBaleOrBag`), a `neededBy` outside today to today + 60 days (`withinHorizon`) or an unknown type (`typeId`, `isFeedType`). A retry with the same `Idempotency-Key` and body answers the stored request with 200. FEED_TYPE_HIDDEN (`details.typeId`); FEED_BUY_REQUEST_LIMIT (`details.max`: 10) at 10 open requests.',
  })
  @ApiHeader({
    name: 'Idempotency-Key',
    required: true,
    description:
      'A UUID made once per attempt and sent again on a retry of it: the same key with the same body answers the first request. A different body gives IDEMPOTENCY_KEY_REUSED. Missing or not a UUID: VALIDATION_FAILED on `Idempotency-Key`.',
    schema: {
      type: 'string',
      format: 'uuid',
      example: '3c1f8e2a-5b7d-4c9e-a1f0-6d2b8c4e7a90',
    },
  })
  @ApiCreatedResponse({
    type: MyFeedBuyRequestResponseDto,
    description: 'The new request, as the owner sees it.',
  })
  @ApiOkResponse({
    type: MyFeedBuyRequestResponseDto,
    description:
      'A retry with the same key and body: the request it made, unchanged.',
  })
  @ApiErrorResponses(
    ErrorCode.FEED_BANNED,
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.FEED_TYPE_HIDDEN,
    ErrorCode.FEED_BUY_REQUEST_LIMIT,
    ErrorCode.IDEMPOTENCY_KEY_REUSED,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ErrorCode.TRANSACTION_CONFLICT,
    ...CUSTOMER_AUTH_ERRORS,
  )
  async createMyFeedBuyRequest(
    @IdempotencyKey() idempotencyKey: string,
    @Body() body: CreateFeedBuyRequestDto,
    @CurrentUser() user: AuthenticatedUser,
    @Res({ passthrough: true }) response: Response,
  ): Promise<MyFeedBuyRequestResponseDto> {
    const { view, created } = await this.createRequest.execute({
      ...toFeedBuyRequestFields(body),
      userId: user.userId,
      idempotencyKey,
    });
    response.status(created ? HttpStatus.CREATED : HttpStatus.OK);
    return toMyFeedBuyRequestResponse(view);
  }

  @Get()
  @ApiOperation({
    operationId: 'customerListMyFeedBuyRequests',
    summary: 'My buy requests',
    description:
      'Customer app, «طلباتي»: newest first; `status` picks a tab as of now (an open request past `expiresAt` is under `expired`); without it, all.',
  })
  @ApiOkResponse({
    type: MyFeedBuyRequestPageResponseDto,
    description: 'One page.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...CUSTOMER_AUTH_ERRORS,
  )
  async listMyFeedBuyRequests(
    @Query() query: ListMyFeedBuyRequestsQueryDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<MyFeedBuyRequestPageResponseDto> {
    const page = await this.listRequests.execute(
      user.userId,
      query.status ?? null,
      toPageRequest(query),
    );
    return {
      items: page.items.map(toMyFeedBuyRequestResponse),
      nextCursor: toNextCursor(page),
    };
  }

  @Get(':id')
  @ApiOperation({
    operationId: 'customerGetMyFeedBuyRequest',
    summary: 'One of my buy requests',
    description:
      'Customer app, «طلباتي» › the request: any status, with the exact location, `allowedActions` and, while removed, the admin’s reason. Another customer’s request is NOT_FOUND.',
  })
  @ApiOkResponse({
    type: MyFeedBuyRequestResponseDto,
    description: 'The request.',
  })
  @ApiErrorResponses(...READ_ERRORS)
  async getMyFeedBuyRequest(
    @Param() params: IdParamDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<MyFeedBuyRequestResponseDto> {
    return toMyFeedBuyRequestResponse(
      await this.getRequest.execute(params.id, user.userId),
    );
  }

  @Patch(':id')
  @ApiOperation({
    operationId: 'customerUpdateMyFeedBuyRequest',
    summary: 'Edit a buy request',
    description:
      'Customer app, «تعديل الطلب»: any subset of the POST fields, only while `open` (else FEED_BUY_REQUEST_ACTION_NOT_ALLOWED with `{status, action: "edit"}`). `expiresAt` is recomputed from the new `neededBy` and the original `createdAt`. The POST’s validation applies; FEED_TYPE_HIDDEN for a change to a hidden type.',
  })
  @ApiOkResponse({
    type: MyFeedBuyRequestResponseDto,
    description: 'The request after the edit.',
  })
  @ApiErrorResponses(
    ErrorCode.FEED_BANNED,
    ...READ_ERRORS,
    ErrorCode.FEED_BUY_REQUEST_ACTION_NOT_ALLOWED,
    ErrorCode.FEED_TYPE_HIDDEN,
    ErrorCode.TRANSACTION_CONFLICT,
  )
  async updateMyFeedBuyRequest(
    @Param() params: IdParamDto,
    @Body() body: UpdateFeedBuyRequestDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<MyFeedBuyRequestResponseDto> {
    return toMyFeedBuyRequestResponse(
      await this.updateRequest.execute({
        id: params.id,
        userId: user.userId,
        changes: toFeedBuyRequestChanges(body),
      }),
    );
  }

  @Post(':id/close')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'customerCloseMyFeedBuyRequest',
    summary: 'Close a buy request',
    description:
      'Customer app, «إغلاق الطلب»: `open` becomes `closed` and leaves the board; closing a closed request answers it unchanged. An expired or removed one is FEED_BUY_REQUEST_ACTION_NOT_ALLOWED with `{status, action: "close"}`. There is no reopen.',
  })
  @ApiOkResponse({
    type: MyFeedBuyRequestResponseDto,
    description: 'The closed request.',
  })
  @ApiErrorResponses(
    ...READ_ERRORS,
    ErrorCode.FEED_BUY_REQUEST_ACTION_NOT_ALLOWED,
    ErrorCode.TRANSACTION_CONFLICT,
  )
  async closeMyFeedBuyRequest(
    @Param() params: IdParamDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<MyFeedBuyRequestResponseDto> {
    return toMyFeedBuyRequestResponse(
      await this.closeRequest.execute(params.id, user.userId),
    );
  }
}
