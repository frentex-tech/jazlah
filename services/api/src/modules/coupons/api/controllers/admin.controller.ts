import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { RequirePermission } from '@common/decorators/require-permission.decorator';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ADMIN_AUTH_ERRORS } from '@common/decorators/admin-auth-errors.constants';
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { BEARER_AUTH_SCHEME } from '@common/decorators/bearer-auth.constants';
import { IdParamDto } from '@common/dto/id-param.dto';
import { ErrorCode } from '@common/errors/error-code.enum';
import { toNextCursor } from '@common/pagination/to-next-cursor';
import { toPageRequest } from '@common/pagination/to-page-request';
import type { AuthenticatedUser } from '@common/auth/authenticated-user.type';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { CouponPageResponseDto } from '../dto/coupon-page-response.dto';
import { CouponResponseDto } from '../dto/coupon-response.dto';
import { CouponUsageResponseDto } from '../dto/coupon-usage-response.dto';
import { CreateCouponDto } from '../dto/create-coupon.dto';
import { ListCouponsQueryDto } from '../dto/list-coupons-query.dto';
import { UpdateCouponDto } from '../dto/update-coupon.dto';
import { CreateCouponUseCase } from '../../application/create-coupon.use-case';
import { GetCouponUsageUseCase } from '../../application/get-coupon-usage.use-case';
import { GetCouponUseCase } from '../../application/get-coupon.use-case';
import { ListCouponsUseCase } from '../../application/list-coupons.use-case';
import { UpdateCouponUseCase } from '../../application/update-coupon.use-case';
import { toCouponChanges } from '../to-coupon-changes';
import { toNewCoupon } from '../to-new-coupon';
import { toCouponResponse } from '../to-coupon-response';

/**
 * Coupons (CRT-API-3): the admin dashboard's list, form and usage; every change is audited.
 */
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@Controller('admin')
@RequirePermission('marketing')
export class AdminCouponsController {
  constructor(
    private readonly listCouponsUseCase: ListCouponsUseCase,
    private readonly getCouponUseCase: GetCouponUseCase,
    private readonly getCouponUsageUseCase: GetCouponUsageUseCase,
    private readonly createCouponUseCase: CreateCouponUseCase,
    private readonly updateCouponUseCase: UpdateCouponUseCase,
  ) {}

  @Get('coupons')
  @ApiTags(API_TAGS.adminCoupons.name)
  @ApiOperation({
    operationId: 'adminListCoupons',
    summary: 'Coupons',
    description:
      'Admin dashboard, marketing, coupons list: newest first, by state or part of the code.',
  })
  @ApiOkResponse({
    type: CouponPageResponseDto,
    description: 'One page of coupons.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async listCoupons(
    @Query() query: ListCouponsQueryDto,
  ): Promise<CouponPageResponseDto> {
    const page = await this.listCouponsUseCase.execute(
      { status: query.status, q: query.q },
      toPageRequest(query),
    );
    return {
      items: page.items.map(toCouponResponse),
      nextCursor: toNextCursor(page),
    };
  }

  @Post('coupons')
  @ApiTags(API_TAGS.adminCoupons.name)
  @ApiOperation({
    operationId: 'adminCreateCoupon',
    summary: 'Create a coupon',
    description:
      'Admin dashboard, new coupon form. COUPON_CODE_TAKEN for a code in use, in any case.',
  })
  @ApiCreatedResponse({
    type: CouponResponseDto,
    description: 'The coupon.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.COUPON_CODE_TAKEN,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async createCoupon(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: CreateCouponDto,
  ): Promise<CouponResponseDto> {
    return toCouponResponse(
      await this.createCouponUseCase.execute(toNewCoupon(body), user.userId),
    );
  }

  @Get('coupons/:id')
  @ApiTags(API_TAGS.adminCoupons.name)
  @ApiOperation({
    operationId: 'adminGetCoupon',
    summary: 'One coupon',
    description:
      'Admin dashboard, coupon form. NOT_FOUND for an unknown coupon.',
  })
  @ApiOkResponse({
    type: CouponResponseDto,
    description: 'The coupon.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async getCoupon(@Param() params: IdParamDto): Promise<CouponResponseDto> {
    return toCouponResponse(await this.getCouponUseCase.execute(params.id));
  }

  @Patch('coupons/:id')
  @ApiTags(API_TAGS.adminCoupons.name)
  @ApiOperation({
    operationId: 'adminUpdateCoupon',
    summary: 'Change a coupon',
    description:
      'Admin dashboard, coupon form "save" and "switch off" (`{ isActive: false }`): only the fields sent change. COUPON_CODE_TAKEN; NOT_FOUND.',
  })
  @ApiOkResponse({
    type: CouponResponseDto,
    description: 'The coupon after the change.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.COUPON_CODE_TAKEN,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async updateCoupon(
    @CurrentUser() user: AuthenticatedUser,
    @Param() params: IdParamDto,
    @Body() body: UpdateCouponDto,
  ): Promise<CouponResponseDto> {
    return toCouponResponse(
      await this.updateCouponUseCase.execute(
        params.id,
        toCouponChanges(body),
        user.userId,
      ),
    );
  }

  @Get('coupons/:id/usage')
  @ApiTags(API_TAGS.adminCoupons.name)
  @ApiOperation({
    operationId: 'adminGetCouponUsage',
    summary: 'How a coupon was used',
    description:
      'Admin dashboard, coupon detail. NOT_FOUND for an unknown coupon.',
  })
  @ApiOkResponse({
    type: CouponUsageResponseDto,
    description: 'The usage.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  async getCouponUsage(
    @Param() params: IdParamDto,
  ): Promise<CouponUsageResponseDto> {
    const usage = await this.getCouponUsageUseCase.execute(params.id);
    return {
      uses: usage.uses,
      distinctCustomers: usage.distinctCustomers,
      totalDiscountHalalas: usage.totalDiscount.halalas,
    };
  }
}
