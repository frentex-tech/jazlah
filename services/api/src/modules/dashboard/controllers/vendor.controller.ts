import { Controller, Get, Query } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { AuthenticatedUser } from '@common/auth/authenticated-user.type';
import { organisationOf } from '@common/auth/organisation-of';
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { BEARER_AUTH_SCHEME } from '@common/decorators/bearer-auth.constants';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { VENDOR_AUTH_ERRORS } from '@common/decorators/vendor-auth-errors.constants';
import { ErrorCode } from '@common/errors/error-code.enum';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { DashboardService } from '../dashboard.service';
import { DashboardOverviewQueryDto } from '../dto/dashboard-overview-query.dto';
import { VendorDashboardOverviewResponseDto } from '../dto/vendor-dashboard-overview-response.dto';

/** The vendor dashboard home: the store's own orders only. */
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@ApiTags(API_TAGS.vendorDashboard.name)
@Controller('vendor/dashboard')
export class VendorDashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get('overview')
  @ApiOperation({
    operationId: 'vendorGetDashboardOverview',
    summary: 'Dashboard overview',
    description:
      'Vendor dashboard, home: the same figures as the admin overview without the best sellers and attention counts, over the signed-in vendor’s own orders only (the store comes from the token). Definitions: docs/frontend/dashboard.md.',
  })
  @ApiOkResponse({
    type: VendorDashboardOverviewResponseDto,
    description: 'The overview of the vendor’s own orders.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...VENDOR_AUTH_ERRORS,
  )
  overview(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: DashboardOverviewQueryDto,
  ): Promise<VendorDashboardOverviewResponseDto> {
    return this.dashboard.vendorOverview(
      organisationOf(user),
      query.range ?? '7d',
    );
  }
}
