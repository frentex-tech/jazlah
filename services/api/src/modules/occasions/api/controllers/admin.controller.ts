import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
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
import { IdParamDto } from '@common/dto/id-param.dto';
import { ReasonDto } from '@common/dto/reason.dto';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import { toNextCursor } from '@common/pagination/to-next-cursor';
import { toPageRequest } from '@common/pagination/to-page-request';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { RequireFeature } from '@modules/settings';
import { CountOccasionsUseCase } from '../../application/count-occasions.use-case';
import { GetAdminOccasionUseCase } from '../../application/get-admin-occasion.use-case';
import { GetOccasionSettingsUseCase } from '../../application/get-occasion-settings.use-case';
import { ListAdminOccasionsUseCase } from '../../application/list-admin-occasions.use-case';
import { QuoteOccasionUseCase } from '../../application/quote-occasion.use-case';
import { RejectOccasionUseCase } from '../../application/reject-occasion.use-case';
import { UpdateOccasionSettingsUseCase } from '../../application/update-occasion-settings.use-case';
import { AdminOccasionCountsResponseDto } from '../dto/admin-occasion-counts-response.dto';
import { AdminOccasionPageResponseDto } from '../dto/admin-occasion-page-response.dto';
import { AdminOccasionResponseDto } from '../dto/admin-occasion-response.dto';
import { ListAdminOccasionsQueryDto } from '../dto/list-admin-occasions-query.dto';
import { OccasionSettingsResponseDto } from '../dto/occasion-settings-response.dto';
import { QuoteOccasionDto } from '../dto/quote-occasion.dto';
import { UpdateOccasionSettingsDto } from '../dto/update-occasion-settings.dto';
import { toAdminOccasionResponse } from '../to-admin-occasion-response';
import { toAdminOccasionSummaryResponse } from '../to-admin-occasion-summary-response';
import { toOccasionSettingsResponse } from '../to-occasion-settings-response';

/**
 * Occasion requests as admins run them (OCC-API-1, contract §5.2): the queue, the counts,
 * the detail, quoting and rejecting under the `orders` area and the `occasions` flag; the
 * settings under `settings`, open while the flag is off so they can be set before launch.
 */
@ApiTags(API_TAGS.adminOccasions.name)
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@Controller('admin/occasions')
export class AdminOccasionsController {
  constructor(
    private readonly listUseCase: ListAdminOccasionsUseCase,
    private readonly countUseCase: CountOccasionsUseCase,
    private readonly getUseCase: GetAdminOccasionUseCase,
    private readonly quoteUseCase: QuoteOccasionUseCase,
    private readonly rejectUseCase: RejectOccasionUseCase,
    private readonly getSettingsUseCase: GetOccasionSettingsUseCase,
    private readonly updateSettingsUseCase: UpdateOccasionSettingsUseCase,
  ) {}

  @Get()
  @RequirePermission('orders')
  @RequireFeature('occasions')
  @ApiOperation({
    operationId: 'adminListOccasions',
    summary: 'The occasions queue',
    description:
      'Admin dashboard, «طلبات المناسبات»: without `status`, `needs_quote` first, then the rest, each newest first. `q` matches a request number or part of the customer’s name or mobile; `from`/`to` filter the event day. A quote that ran out shows `expired` at once.',
  })
  @ApiOkResponse({
    type: AdminOccasionPageResponseDto,
    description: 'One page of requests.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async list(
    @Query() query: ListAdminOccasionsQueryDto,
  ): Promise<AdminOccasionPageResponseDto> {
    const { page, customers, pickupPoint, orderNumbers } =
      await this.listUseCase.execute(query, toPageRequest(query));
    return {
      items: page.items.map((request) =>
        toAdminOccasionSummaryResponse(
          request,
          customers.get(request.userId),
          pickupPoint,
          request.orderId === null
            ? null
            : (orderNumbers.get(request.orderId) ?? null),
        ),
      ),
      nextCursor: toNextCursor(page),
    };
  }

  @Get('counts')
  @RequirePermission('orders')
  @RequireFeature('occasions')
  @ApiOperation({
    operationId: 'adminCountOccasions',
    summary: 'Occasion requests per status',
    description:
      'Admin dashboard, the queue’s tabs and the nav badge: requests per status, whatever the filters, and how many balances are past due.',
  })
  @ApiOkResponse({
    type: AdminOccasionCountsResponseDto,
    description: 'The counts.',
  })
  @ApiErrorResponses(
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  count(): Promise<AdminOccasionCountsResponseDto> {
    return this.countUseCase.execute();
  }

  @Get('settings')
  @RequirePermission('settings')
  @ApiOperation({
    operationId: 'adminGetOccasionSettings',
    summary: 'The occasion rules',
    description:
      'Admin dashboard, occasions settings: deposit, review thresholds, quote validity, daily carcasses, arrival windows and the products on offer. Open while the `occasions` flag is off.',
  })
  @ApiOkResponse({
    type: OccasionSettingsResponseDto,
    description: 'The rules.',
  })
  @ApiErrorResponses(ErrorCode.SERVICE_UNAVAILABLE, ...ADMIN_AUTH_ERRORS)
  async getSettings(): Promise<OccasionSettingsResponseDto> {
    return toOccasionSettingsResponse(await this.getSettingsUseCase.execute());
  }

  @Put('settings')
  @RequirePermission('settings')
  @ApiOperation({
    operationId: 'adminUpdateOccasionSettings',
    summary: 'Replace the occasion rules',
    description:
      'Admin dashboard, occasions settings: a full replace, applied to the next request and quote; recorded in the audit log. Open while the `occasions` flag is off.',
  })
  @ApiOkResponse({
    type: OccasionSettingsResponseDto,
    description: 'The rules as saved.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async updateSettings(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: UpdateOccasionSettingsDto,
  ): Promise<OccasionSettingsResponseDto> {
    const saved = await this.updateSettingsUseCase.execute(user.userId, {
      depositPct: body.depositPct,
      reviewThresholdCarcasses: body.reviewThresholdCarcasses,
      reviewThresholdHalalas: body.reviewThresholdHalalas,
      balanceDueDaysBefore: body.balanceDueDaysBefore,
      quoteValidityHours: body.quoteValidityHours,
      carcassesPerDay: body.carcassesPerDay,
      arrivalWindows: body.arrivalWindows.map(({ start, end }) => ({
        start,
        end,
      })),
      productIds: body.productIds,
    });
    return toOccasionSettingsResponse(saved);
  }

  @Get(':id')
  @RequirePermission('orders')
  @RequireFeature('occasions')
  @ApiOperation({
    operationId: 'adminGetOccasion',
    summary: 'An occasion request',
    description:
      'Admin dashboard, request detail: lines, price breakdown, quote, payment parts, timeline and the customer; `allowedActions` says whether it can be quoted or rejected now. NOT_FOUND for an unknown id.',
  })
  @ApiOkResponse({
    type: AdminOccasionResponseDto,
    description: 'The request.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async get(@Param() params: IdParamDto): Promise<AdminOccasionResponseDto> {
    return toAdminOccasionResponse(await this.getUseCase.execute(params.id));
  }

  @Post(':id/quote')
  @HttpCode(HttpStatus.OK)
  @RequirePermission('orders')
  @RequireFeature('occasions')
  @ApiOperation({
    operationId: 'adminQuoteOccasion',
    summary: 'Quote an occasion request',
    description:
      'Admin dashboard, «تسعير الطلب»: the price per carcass replaces the unit price of every line the customer chose; a linked animal (`linkedAnimal`) is added as a line of its own at its agreed price (`lines[].reservedAnimalId`), never priced by the admin; total = carcass price × the customer’s carcasses + the animal’s agreed price + cook extras + services + delivery. Only from `needs_quote` or `expired` (QUOTE_NOT_ALLOWED otherwise). OCCASION_COOKING_MIXED (`details.lineIndex`) for a request mixing cooked and raw lines (made before that rule). OCCASION_QUOTE_COVERED_BY_ANIMAL (`details.prepaidHalalas`) when the total is not above the animal’s deposit and credit (nothing would be left to pay). The customer is notified; audited.',
  })
  @ApiOkResponse({
    type: AdminOccasionResponseDto,
    description: 'The request, `quoted`.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.QUOTE_NOT_ALLOWED,
    ErrorCode.OCCASION_COOKING_MIXED,
    ErrorCode.OCCASION_QUOTE_COVERED_BY_ANIMAL,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async quote(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @Body() body: QuoteOccasionDto,
  ): Promise<AdminOccasionResponseDto> {
    return toAdminOccasionResponse(
      await this.quoteUseCase.execute(user.userId, params.id, {
        carcassUnit: Money.of(body.carcassUnitHalalas),
        services: Money.of(body.servicesHalalas),
        delivery: Money.of(body.deliveryHalalas),
        note: body.note === undefined || body.note === '' ? null : body.note,
      }),
    );
  }

  @Post(':id/reject')
  @HttpCode(HttpStatus.OK)
  @RequirePermission('orders')
  @RequireFeature('occasions')
  @ApiOperation({
    operationId: 'adminRejectOccasion',
    summary: 'Reject an occasion request',
    description:
      'Admin dashboard, «رفض الطلب»: cancels a request with no payment (`needs_quote`, `quoted`, `accepted`, `expired`; OCCASION_ACTION_NOT_ALLOWED otherwise) with a reason the customer sees in the notification; an order still waiting for its first payment is cancelled with it. Once paid, cancel the order instead. Audited.',
  })
  @ApiOkResponse({
    type: AdminOccasionResponseDto,
    description: 'The request, `cancelled` by admin.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.OCCASION_ACTION_NOT_ALLOWED,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async reject(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @Body() body: ReasonDto,
  ): Promise<AdminOccasionResponseDto> {
    return toAdminOccasionResponse(
      await this.rejectUseCase.execute(user.userId, params.id, body.reason),
    );
  }
}
