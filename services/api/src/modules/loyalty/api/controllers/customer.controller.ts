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
import { notImplemented } from '@common/errors/not-implemented';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { PointsResponseDto } from '../dto/points-response.dto';
import { PointsTransactionPageResponseDto } from '../dto/points-transaction-page-response.dto';

/**
 * The customer’s loyalty points (LOY-API-1, FR-LOY-01..04). Every operation answers NOT_IMPLEMENTED (501) until its task lands; the shapes are the contract.
 */
@ApiTags(API_TAGS.customerLoyalty.name)
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@Controller('customer/points')
export class CustomerLoyaltyController {
  @Get()
  @ApiOperation({
    operationId: 'customerGetPoints',
    summary: 'My points',
    description:
      'Customer app, «نقاطي» and «المكافآت», and the payment step (how many points may be redeemed). Refused with FEATURE_DISABLED while the `loyalty` flag is off. Until LOY-API-1 lands: NOT_IMPLEMENTED.',
  })
  @ApiOkResponse({
    type: PointsResponseDto,
    description: 'The balance and the rules.',
  })
  @ApiErrorResponses(
    ErrorCode.NOT_IMPLEMENTED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...CUSTOMER_AUTH_ERRORS,
  )
  getPoints(): Promise<PointsResponseDto> {
    return notImplemented('LOY-API-1');
  }

  @Get('transactions')
  @ApiOperation({
    operationId: 'customerListPointsTransactions',
    summary: 'My points history',
    description:
      'Customer app, «سجل النقاط»: earned, redeemed, expired and adjusted points, newest first (FR-LOY-03). Refused with FEATURE_DISABLED while the `loyalty` flag is off. Until LOY-API-1 lands: NOT_IMPLEMENTED.',
  })
  @ApiOkResponse({
    type: PointsTransactionPageResponseDto,
    description: 'One page of movements.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_IMPLEMENTED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...CUSTOMER_AUTH_ERRORS,
  )
  listPointsTransactions(
    @Query() query: PageQueryDto,
  ): Promise<PointsTransactionPageResponseDto> {
    return notImplemented('LOY-API-1', query);
  }
}
