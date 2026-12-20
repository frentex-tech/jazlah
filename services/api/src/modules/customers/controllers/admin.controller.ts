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
import type { AuthenticatedUser } from '@common/auth/authenticated-user.type';
import { CurrentUser } from '@common/decorators/current-user.decorator';
import { ErrorCode } from '@common/errors/error-code.enum';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { AdminCustomersService } from '../admin-customers.service';
import { AdminCustomerPageResponseDto } from '../dto/admin-customer-page-response.dto';
import { AdminCustomerResponseDto } from '../dto/admin-customer-response.dto';
import { IdParamDto } from '@common/dto/id-param.dto';
import { ListAdminCustomersQueryDto } from '../dto/list-admin-customers-query.dto';
import { ReasonDto } from '@common/dto/reason.dto';

/** Customers as admins see them (ADM-API-2, issue #112). */
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@Controller('admin')
@RequirePermission('customers')
export class AdminCustomersController {
  constructor(private readonly customers: AdminCustomersService) {}

  @Get('customers')
  @ApiTags(API_TAGS.adminCustomers.name)
  @ApiOperation({
    operationId: 'adminListCustomers',
    summary: 'Customers',
    description:
      'Admin dashboard, customers page: newest first, filtered. A customer is a user never granted staff access.',
  })
  @ApiOkResponse({
    type: AdminCustomerPageResponseDto,
    description: 'One page.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  listCustomers(
    @Query() query: ListAdminCustomersQueryDto,
  ): Promise<AdminCustomerPageResponseDto> {
    return this.customers.list(query);
  }

  @Get('customers/:id')
  @ApiTags(API_TAGS.adminCustomers.name)
  @ApiOperation({
    operationId: 'adminGetCustomer',
    summary: 'A customer',
    description: 'Admin dashboard, customer detail.',
  })
  @ApiOkResponse({
    type: AdminCustomerResponseDto,
    description: 'The customer.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  getCustomer(@Param() params: IdParamDto): Promise<AdminCustomerResponseDto> {
    return this.customers.get(params.id);
  }

  @Post('customers/:id/block')
  @HttpCode(HttpStatus.OK)
  @ApiTags(API_TAGS.adminCustomers.name)
  @ApiOperation({
    operationId: 'adminBlockCustomer',
    summary: 'Block a customer',
    description:
      'Admin dashboard: from the next request every customer route answers them 403 ACCOUNT_DISABLED, an access token already issued included, and sign-in and token refresh are refused. Orders already placed carry on. Audited with the reason. Blocking a blocked customer changes nothing.',
  })
  @ApiOkResponse({
    type: AdminCustomerResponseDto,
    description: 'The customer after it.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  blockCustomer(
    @Param() params: IdParamDto,
    @Body() body: ReasonDto,
    @CurrentUser() user: AuthenticatedUser,
    @Ip() ip: string,
  ): Promise<AdminCustomerResponseDto> {
    return this.customers.block(params.id, body.reason, user.userId, ip);
  }

  @Post('customers/:id/unblock')
  @HttpCode(HttpStatus.OK)
  @ApiTags(API_TAGS.adminCustomers.name)
  @ApiOperation({
    operationId: 'adminUnblockCustomer',
    summary: 'Unblock a customer',
    description:
      'Admin dashboard. Audited. Unblocking an active customer changes nothing.',
  })
  @ApiOkResponse({
    type: AdminCustomerResponseDto,
    description: 'The customer after it.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  unblockCustomer(
    @Param() params: IdParamDto,
    @CurrentUser() user: AuthenticatedUser,
    @Ip() ip: string,
  ): Promise<AdminCustomerResponseDto> {
    return this.customers.unblock(params.id, user.userId, ip);
  }
}
