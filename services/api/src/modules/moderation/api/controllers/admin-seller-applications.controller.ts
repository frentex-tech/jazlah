import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Ip,
  Param,
  Post,
  Query,
} from '@nestjs/common';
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
import { RequirePermission } from '@common/decorators/require-permission.decorator';
import { IdParamDto } from '@common/dto/id-param.dto';
import { ErrorCode } from '@common/errors/error-code.enum';
import { toNextCursor } from '@common/pagination/to-next-cursor';
import { toPageRequest } from '@common/pagination/to-page-request';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { RequireFeature } from '@modules/settings';
import { ApproveSellerApplicationUseCase } from '../../application/approve-seller-application.use-case';
import { CountSellerApplicationsUseCase } from '../../application/count-seller-applications.use-case';
import { GetSellerApplicationUseCase } from '../../application/get-seller-application.use-case';
import { ListSellerApplicationsUseCase } from '../../application/list-seller-applications.use-case';
import { RejectSellerApplicationUseCase } from '../../application/reject-seller-application.use-case';
import { AdminFeedSellerApplicationCountsResponseDto } from '../dto/admin-feed-seller-application-counts-response.dto';
import { AdminSellerApplicationPageResponseDto } from '../dto/admin-seller-application-page-response.dto';
import { AdminSellerApplicationResponseDto } from '../dto/admin-seller-application-response.dto';
import { ListSellerApplicationsQueryDto } from '../dto/list-seller-applications-query.dto';
import { RejectSellerApplicationDto } from '../dto/reject-seller-application.dto';
import { toAdminSellerApplicationResponse } from '../to-admin-seller-application-response';

/** The errors approve and reject share (contract §5.2). */
const DECISION_ERRORS = [
  ErrorCode.VALIDATION_FAILED,
  ErrorCode.NOT_FOUND,
  ErrorCode.SELLER_APPLICATION_NOT_PENDING,
  ErrorCode.FEATURE_DISABLED,
  ErrorCode.TRANSACTION_CONFLICT,
  ErrorCode.SERVICE_UNAVAILABLE,
  ...ADMIN_AUTH_ERRORS,
] as const;

/** Feed seller applications on the admin desk (contract §5.2): area `feed`, flag `feed`. */
@ApiTags(API_TAGS.adminFeedModeration.name)
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@RequirePermission('feed')
@RequireFeature('feed')
@Controller('admin/feed/seller-applications')
export class AdminSellerApplicationsController {
  constructor(
    private readonly listUseCase: ListSellerApplicationsUseCase,
    private readonly getUseCase: GetSellerApplicationUseCase,
    private readonly approveUseCase: ApproveSellerApplicationUseCase,
    private readonly rejectUseCase: RejectSellerApplicationUseCase,
    private readonly countUseCase: CountSellerApplicationsUseCase,
  ) {}

  @Get()
  @ApiOperation({
    operationId: 'adminListFeedSellerApplications',
    summary: 'Feed seller applications',
    description:
      'Admin dashboard, seller applications: without `status`, `pending` first (oldest first), then the rest newest first. `q` matches the applicant’s name, mobile or business name. Each item is the detail, with a freshly signed CR document. Area `feed`.',
  })
  @ApiOkResponse({
    type: AdminSellerApplicationPageResponseDto,
    description: 'One page of applications.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async list(
    @Query() query: ListSellerApplicationsQueryDto,
  ): Promise<AdminSellerApplicationPageResponseDto> {
    const page = await this.listUseCase.execute(
      { status: query.status, q: query.q },
      toPageRequest(query),
    );
    return {
      items: page.items.map(toAdminSellerApplicationResponse),
      nextCursor: toNextCursor(page),
    };
  }

  @Get('counts')
  @ApiOperation({
    operationId: 'adminCountFeedSellerApplications',
    summary: 'Feed seller application counts',
    description:
      'Admin dashboard, the «طلبات البائعين» status tabs and nav badge: per status, whatever the filters. Area `feed`.',
  })
  @ApiOkResponse({
    type: AdminFeedSellerApplicationCountsResponseDto,
    description: 'The counts.',
  })
  @ApiErrorResponses(
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  counts(): Promise<AdminFeedSellerApplicationCountsResponseDto> {
    return this.countUseCase.execute();
  }

  @Get(':id')
  @ApiOperation({
    operationId: 'adminGetFeedSellerApplication',
    summary: 'A feed seller application',
    description:
      'Admin dashboard, application detail; `allowedActions` says whether it can be approved or rejected now. Area `feed`.',
  })
  @ApiOkResponse({
    type: AdminSellerApplicationResponseDto,
    description: 'The application.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async get(
    @Param() params: IdParamDto,
  ): Promise<AdminSellerApplicationResponseDto> {
    return toAdminSellerApplicationResponse(
      await this.getUseCase.execute(params.id),
    );
  }

  @Post(':id/approve')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'adminApproveFeedSellerApplication',
    summary: 'Approve a feed seller',
    description:
      'Admin dashboard: makes the applicant a feed seller; a banned applicant stays banned. Only while `pending` (SELLER_APPLICATION_NOT_PENDING `details.status` otherwise, a repeat included). The applicant gets `feed_seller_approved`; audited. Body `{}`. Area `feed`.',
  })
  @ApiOkResponse({
    type: AdminSellerApplicationResponseDto,
    description: 'The application, `approved`.',
  })
  @ApiErrorResponses(...DECISION_ERRORS)
  async approve(
    @CurrentUser() user: AuthenticatedUser,
    @Ip() ip: string | undefined,
    @Param() params: IdParamDto,
  ): Promise<AdminSellerApplicationResponseDto> {
    return toAdminSellerApplicationResponse(
      await this.approveUseCase.execute(user.userId, ip ?? null, params.id),
    );
  }

  @Post(':id/reject')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'adminRejectFeedSellerApplication',
    summary: 'Reject a feed seller application',
    description:
      'Admin dashboard: rejects with a reason code and an optional note (required with `other`), shown to the applicant. Only while `pending` (SELLER_APPLICATION_NOT_PENDING otherwise). The applicant gets `feed_seller_rejected`; audited. Area `feed`.',
  })
  @ApiOkResponse({
    type: AdminSellerApplicationResponseDto,
    description: 'The application, `rejected`.',
  })
  @ApiErrorResponses(...DECISION_ERRORS)
  async reject(
    @CurrentUser() user: AuthenticatedUser,
    @Ip() ip: string | undefined,
    @Param() params: IdParamDto,
    @Body() body: RejectSellerApplicationDto,
  ): Promise<AdminSellerApplicationResponseDto> {
    return toAdminSellerApplicationResponse(
      await this.rejectUseCase.execute(user.userId, ip ?? null, params.id, {
        reasonCode: body.reasonCode,
        note: body.note ?? null,
      }),
    );
  }
}
