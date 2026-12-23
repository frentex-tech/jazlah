import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Ip,
  Param,
  Post,
  Put,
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
import { ErrorCode } from '@common/errors/error-code.enum';
import { resolveLanguage } from '@common/i18n/resolve-language';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { RequireFeature } from '@modules/settings';
import { AdhaBoardService } from '../adha-board.service';
import { AdhaSeasonService } from '../adha-season.service';
import { AdhaBoardQueryDto } from '../dto/adha-board-query.dto';
import { AdhaBoardResponseDto } from '../dto/adha-board-response.dto';
import { AdhaDayDateParamDto } from '../dto/adha-day-date-param.dto';
import { AdhaExportResponseDto } from '../dto/adha-export-response.dto';
import { ExportAdhaDayQueryDto } from '../dto/export-adha-day-query.dto';
import { AdhaCuttingStyleListResponseDto } from '../dto/adha-cutting-style-list-response.dto';
import { AdhaSeasonResponseDto } from '../dto/adha-season-response.dto';
import { ReplaceAdhaSeasonDto } from '../dto/replace-adha-season.dto';

/**
 * The Eid al-Adha season in the admin dashboard (ADH-API-1 #131), behind the `adha` flag:
 * area `settings`, except the daily board and the slaughter list (area `orders`).
 */
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@ApiTags(API_TAGS.adminAdha.name)
@Controller('admin/adha-season')
@RequirePermission('settings')
@RequireFeature('adha')
export class AdminAdhaController {
  constructor(
    private readonly season: AdhaSeasonService,
    private readonly boards: AdhaBoardService,
  ) {}

  @Get()
  @ApiOperation({
    operationId: 'adminGetAdhaSeason',
    summary: 'The Eid al-Adha season',
    description:
      'Admin dashboard, «موسم الأضاحي»: the season with its days (by date, with label and Hijri day), slots (by start), capacities per vendor (a day’s is the sum of its slots’), cuts and the `phase` now. NOT_FOUND before the first save: show the empty form.',
  })
  @ApiOkResponse({ type: AdhaSeasonResponseDto, description: 'The season.' })
  @ApiErrorResponses(
    ErrorCode.NOT_FOUND,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  get(): Promise<AdhaSeasonResponseDto> {
    return this.season.admin();
  }

  @Put()
  @ApiOperation({
    operationId: 'adminReplaceAdhaSeason',
    summary: 'Save the Eid al-Adha season',
    description:
      'Admin dashboard, «موسم الأضاحي» save: replaces the whole season (also while active, e.g. to move `eidDate`). A slot sent with the same day and start keeps its id and bookings. VALIDATION_FAILED with the constraint names of each field’s description. ADHA_SLOT_HAS_BOOKINGS for a removed slot or day with bookings, ADHA_CAPACITY_BELOW_BOOKED for a capacity below one vendor’s bookings, ADHA_SEASON_EMPTIED for no day while active; nothing changes then. Answers what the next GET answers. Audited.',
  })
  @ApiOkResponse({
    type: AdhaSeasonResponseDto,
    description: 'The season after it.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.ADHA_SLOT_HAS_BOOKINGS,
    ErrorCode.ADHA_CAPACITY_BELOW_BOOKED,
    ErrorCode.ADHA_SEASON_EMPTIED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  replace(
    @Body() body: ReplaceAdhaSeasonDto,
    @CurrentUser() user: AuthenticatedUser,
    @Ip() ip: string | undefined,
  ): Promise<AdhaSeasonResponseDto> {
    return this.season.replace(body, { userId: user.userId, ip: ip ?? null });
  }

  @Post('activate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'adminActivateAdhaSeason',
    summary: 'Turn the season on',
    description:
      'Admin dashboard, «تفعيل الموسم»: the seasonal UI and Adha products show while the phase is open. NOT_FOUND before the first save; ADHA_SEASON_NO_DAYS without a day or with a day without a slot; ADHA_SEASON_ENDED when the last day is before today in Riyadh. Already on: the same answer, not audited again. Audited.',
  })
  @ApiOkResponse({ type: AdhaSeasonResponseDto, description: 'The season.' })
  @ApiErrorResponses(
    ErrorCode.NOT_FOUND,
    ErrorCode.ADHA_SEASON_NO_DAYS,
    ErrorCode.ADHA_SEASON_ENDED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  activate(
    @CurrentUser() user: AuthenticatedUser,
    @Ip() ip: string | undefined,
  ): Promise<AdhaSeasonResponseDto> {
    return this.season.activate({ userId: user.userId, ip: ip ?? null });
  }

  @Post('deactivate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'adminDeactivateAdhaSeason',
    summary: 'Turn the season off',
    description:
      'Admin dashboard, «إيقاف الموسم»: hides Adha products and the seasonal UI and refuses new Adha checkouts; orders already placed go on as usual. NOT_FOUND before the first save. Already off: the same answer, not audited again. Audited.',
  })
  @ApiOkResponse({ type: AdhaSeasonResponseDto, description: 'The season.' })
  @ApiErrorResponses(
    ErrorCode.NOT_FOUND,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  deactivate(
    @CurrentUser() user: AuthenticatedUser,
    @Ip() ip: string | undefined,
  ): Promise<AdhaSeasonResponseDto> {
    return this.season.deactivate({ userId: user.userId, ip: ip ?? null });
  }

  @Get('cutting-styles')
  @ApiOperation({
    operationId: 'adminListAdhaCuttingStyles',
    summary: 'The cutting styles a season day can offer',
    description:
      'Admin dashboard, the season form’s cut picker: every active cutting style, oldest first, not paged (under `settings`, unlike GET /v1/admin/lists/cutting-styles).',
  })
  @ApiOkResponse({
    type: AdhaCuttingStyleListResponseDto,
    description: 'The active cutting styles.',
  })
  @ApiErrorResponses(
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  cuttingStyles(): Promise<AdhaCuttingStyleListResponseDto> {
    return this.season.cuttingStyles();
  }

  @Get('board')
  @RequirePermission('orders')
  @ApiOperation({
    operationId: 'adminGetAdhaBoard',
    summary: 'The season’s daily board',
    description:
      'Admin dashboard, «لوحة الأضاحي» (area `orders`): per season day and slot, the carcasses booked (orders not cancelled; an unpaid order past its expiry left out) against the capacity of the vendors counted (active vendors with a published Adha product; × 1 with `vendorId`), the percent and status, the bookings by meat type and per vendor. Vendor names in the `Accept-Language` language. The client computes nothing. NOT_FOUND before the first save.',
  })
  @ApiOkResponse({ type: AdhaBoardResponseDto, description: 'The board.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  board(
    @Query() query: AdhaBoardQueryDto,
    @Headers('accept-language') language: string | undefined,
  ): Promise<AdhaBoardResponseDto> {
    return this.boards.board(query.vendorId, resolveLanguage(language));
  }

  @Get('days/:date/export')
  @RequirePermission('orders')
  @ApiOperation({
    operationId: 'adminExportAdhaDay',
    summary: 'Export a season day’s slaughter list',
    description:
      'Admin dashboard, «تصدير كشف الذبح» (area `orders`): the day’s orders not cancelled (an unpaid order past its expiry left out) as CSV, one row per order line, by slot start then order number, headers and values in `lang`; «حالة الدفع» tells paid from awaiting. The store column only without `vendorId`. Answers JSON, as GET /v1/admin/orders/export: save `content` under `fileName`. NOT_FOUND when `date` is not a season day or before the first save.',
  })
  @ApiOkResponse({
    type: AdhaExportResponseDto,
    description: 'The slaughter list.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  exportDay(
    @Param() params: AdhaDayDateParamDto,
    @Query() query: ExportAdhaDayQueryDto,
  ): Promise<AdhaExportResponseDto> {
    return this.boards.export(params.date, query.vendorId, query.lang ?? 'ar');
  }
}
