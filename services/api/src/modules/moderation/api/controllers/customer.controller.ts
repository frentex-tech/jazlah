import { Body, Controller, HttpStatus, Post, Res } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { Response } from 'express';
import type { AuthenticatedUser } from '@common/auth/authenticated-user.type';
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { BEARER_AUTH_SCHEME } from '@common/decorators/bearer-auth.constants';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { CUSTOMER_AUTH_ERRORS } from '@common/decorators/customer-auth-errors.constants';
import { ErrorCode } from '@common/errors/error-code.enum';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { FeatureFlagsService } from '@modules/settings';
import { CreateFeedReportUseCase } from '../../application/create-feed-report.use-case';
import { CreateFeedReportDto } from '../dto/create-feed-report.dto';
import { CustomerReportResponseDto } from '../dto/customer-report-response.dto';
import { toCustomerReportResponse } from '../to-customer-report-response';

/**
 * A customer's reports (contract §5.1): one endpoint, behind `feed` for a listing or buy
 * request and `chat` for a conversation. The flag depends on the body, so it is checked in
 * the handler, as the staff role change does; there is no customer list or detail.
 */
@ApiTags(API_TAGS.customerReports.name)
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@Controller('customer/reports')
export class CustomerReportsController {
  constructor(
    private readonly createReport: CreateFeedReportUseCase,
    private readonly flags: FeatureFlagsService,
  ) {}

  @Post()
  @ApiOperation({
    operationId: 'customerCreateReport',
    summary: 'Report a listing, a buy request or a conversation',
    description:
      'Customer app, «الإبلاغ عن الإعلان» / «الإبلاغ عن المحادثة»: 201 with a new report, or 200 with the one already open for the same target (a double tap is safe). FEATURE_DISABLED while `feed` is off (listing, buy request) or `chat` is off (conversation). NOT_FOUND for a post the caller can’t see or a conversation they aren’t in; REPORT_OWN_CONTENT for their own post. A banned customer can still report.',
  })
  // One documented success per operation (openapi-document.spec): the 200 repeat has the same body.
  @ApiCreatedResponse({
    type: CustomerReportResponseDto,
    description:
      'The new report; 200 with the same body when one was already open for this target.',
  })
  @ApiErrorResponses(
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.REPORT_OWN_CONTENT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...CUSTOMER_AUTH_ERRORS,
  )
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: CreateFeedReportDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<CustomerReportResponseDto> {
    await this.flags.assertEnabled(
      body.targetType === 'conversation' ? 'chat' : 'feed',
    );
    const { report, created } = await this.createReport.execute({
      reporterId: user.userId,
      targetType: body.targetType,
      targetId: body.targetId,
      reason: body.reason,
      note: body.note ?? null,
    });
    response.status(created ? HttpStatus.CREATED : HttpStatus.OK);
    return toCustomerReportResponse(report);
  }
}
