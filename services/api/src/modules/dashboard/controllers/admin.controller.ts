import { Controller, Get, Query } from '@nestjs/common';
import { RequirePermission } from '@common/decorators/require-permission.decorator';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ADMIN_AUTH_ERRORS } from '@common/decorators/admin-auth-errors.constants';
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { BEARER_AUTH_SCHEME } from '@common/decorators/bearer-auth.constants';
import { ErrorCode } from '@common/errors/error-code.enum';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { DashboardService } from '../dashboard.service';
import { AdminDashboardOverviewResponseDto } from '../dto/admin-dashboard-overview-response.dto';
import { DashboardOverviewQueryDto } from '../dto/dashboard-overview-query.dto';
import { AdminDashboardKpisResponseDto } from '../dto/admin-dashboard-kpis-response.dto';
import { DashboardKpisQueryDto } from '../dto/dashboard-kpis-query.dto';

/** The admin dashboard home. */
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@ApiTags(API_TAGS.adminDashboard.name)
@Controller('admin/dashboard')
@RequirePermission('overview')
export class AdminDashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get('overview')
  @ApiOperation({
    operationId: 'adminGetDashboardOverview',
    summary: 'Dashboard overview',
    description:
      'Admin dashboard, home (لوحة المعلومات): today’s orders, sales, average order value and on-time delivery against yesterday, orders per day over the window, today’s orders by status group, the five best-selling stores of the window and the attention counts, over every store. Riyadh days; amounts in halalas. Definitions: docs/frontend/dashboard.md.',
  })
  @ApiOkResponse({
    type: AdminDashboardOverviewResponseDto,
    description: 'The overview.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  overview(
    @Query() query: DashboardOverviewQueryDto,
  ): Promise<AdminDashboardOverviewResponseDto> {
    return this.dashboard.adminOverview(query.range ?? '7d');
  }

  @Get('kpis')
  @ApiOperation({
    operationId: 'adminGetDashboardKpis',
    summary: 'KPIs over a range',
    description:
      'Admin dashboard, reports: orders, sales net of refunds, new customers, cash-on-delivery share and top products over a range of Riyadh days. Refunds are those completed in the range; product sales are line totals (refunds are per order). Definitions: docs/frontend/dashboard.md.',
  })
  @ApiOkResponse({
    type: AdminDashboardKpisResponseDto,
    description: 'The KPIs.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  getDashboardKpis(
    @Query() query: DashboardKpisQueryDto,
  ): Promise<AdminDashboardKpisResponseDto> {
    return this.dashboard.adminKpis(query.from, query.to);
  }
}
