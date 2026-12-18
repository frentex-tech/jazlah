import { Controller, Get, Query } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { BEARER_AUTH_SCHEME } from '@common/decorators/bearer-auth.constants';
import { CUSTOMER_AUTH_ERRORS } from '@common/decorators/customer-auth-errors.constants';
import { PageQueryDto } from '@common/dto/page-query.dto';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { AuthenticatedUser } from '@common/auth/authenticated-user.type';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { toPageRequest } from '@common/pagination/to-page-request';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { RequireFeature } from '@modules/settings';
import { PointsResponseDto } from '../dto/points-response.dto';
import { PointsTransactionPageResponseDto } from '../dto/points-transaction-page-response.dto';
import { GetPointsUseCase } from '../../application/get-points.use-case';
import { ListPointsTransactionsUseCase } from '../../application/list-points-transactions.use-case';
import { toPointsResponse } from '../to-points-response';
import { toPointsTransactionPageResponse } from '../to-points-transaction-page-response';

/**
 * The customer’s loyalty points (LOY-API-1, FR-LOY-01..04).
 */
@ApiTags(API_TAGS.customerLoyalty.name)
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@RequireFeature('loyalty')
@Controller('customer/points')
export class CustomerLoyaltyController {
  constructor(
    private readonly getPointsUseCase: GetPointsUseCase,
    private readonly listPointsTransactionsUseCase: ListPointsTransactionsUseCase,
  ) {}

  @Get()
  @ApiOperation({
    operationId: 'customerGetPoints',
    summary: 'My points',
    description:
      'Customer app, «نقاطي» and «المكافآت», and the payment step (how many points may be redeemed). Refused with FEATURE_DISABLED while the `loyalty` flag is off.',
  })
  @ApiOkResponse({
    type: PointsResponseDto,
    description: 'The balance and the rules.',
  })
  @ApiErrorResponses(
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...CUSTOMER_AUTH_ERRORS,
  )
  async getPoints(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<PointsResponseDto> {
    return toPointsResponse(await this.getPointsUseCase.execute(user.userId));
  }

  @Get('transactions')
  @ApiOperation({
    operationId: 'customerListPointsTransactions',
    summary: 'My points history',
    description:
      'Customer app, «سجل النقاط»: earned, redeemed, expired and adjusted points, newest first (FR-LOY-03). Refused with FEATURE_DISABLED while the `loyalty` flag is off.',
  })
  @ApiOkResponse({
    type: PointsTransactionPageResponseDto,
    description: 'One page of movements.',
  })
  @ApiErrorResponses(
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...CUSTOMER_AUTH_ERRORS,
  )
  async listPointsTransactions(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: PageQueryDto,
  ): Promise<PointsTransactionPageResponseDto> {
    return toPointsTransactionPageResponse(
      await this.listPointsTransactionsUseCase.execute(
        user.userId,
        toPageRequest(query),
      ),
    );
  }
}
