import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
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
import { ADMIN_AUTH_ERRORS } from '@common/decorators/admin-auth-errors.constants';
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { BEARER_AUTH_SCHEME } from '@common/decorators/bearer-auth.constants';
import { ErrorCode } from '@common/errors/error-code.enum';
import { notImplemented } from '@common/errors/not-implemented';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { AdminCustomerPageResponseDto } from '../dto/admin-customer-page-response.dto';
import { AdminCustomerResponseDto } from '../dto/admin-customer-response.dto';
import { IdParamDto } from '@common/dto/id-param.dto';
import { ListAdminCustomersQueryDto } from '../dto/list-admin-customers-query.dto';
import { ReasonDto } from '@common/dto/reason.dto';

/**
 * Customers as admins see them (ADM-API-2). Every operation answers NOT_IMPLEMENTED (501) until its task lands; the shapes are the contract.
 */
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@Controller('admin')
export class AdminCustomersController {
  @Get('customers')
  @ApiTags(API_TAGS.adminCustomers.name)
  @ApiOperation({
    operationId: 'adminListCustomers',
    summary: 'Customers',
    description:
      'Admin dashboard, customers page: newest first, filtered. Until ADM-API-2 lands: NOT_IMPLEMENTED.',
  })
  @ApiOkResponse({
    type: AdminCustomerPageResponseDto,
    description: 'One page.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_IMPLEMENTED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  listCustomers(
    @Query() query: ListAdminCustomersQueryDto,
  ): Promise<AdminCustomerPageResponseDto> {
    return notImplemented('ADM-API-2', query);
  }

  @Get('customers/:id')
  @ApiTags(API_TAGS.adminCustomers.name)
  @ApiOperation({
    operationId: 'adminGetCustomer',
    summary: 'A customer',
    description:
      'Admin dashboard, customer detail. Until ADM-API-2 lands: NOT_IMPLEMENTED.',
  })
  @ApiOkResponse({
    type: AdminCustomerResponseDto,
    description: 'The customer.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.NOT_IMPLEMENTED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  getCustomer(@Param() params: IdParamDto): Promise<AdminCustomerResponseDto> {
    return notImplemented('ADM-API-2', params);
  }

  @Post('customers/:id/block')
  @HttpCode(HttpStatus.OK)
  @ApiTags(API_TAGS.adminCustomers.name)
  @ApiOperation({
    operationId: 'adminBlockCustomer',
    summary: 'Block a customer',
    description:
      'Admin dashboard: refuses their sign-in and new orders, and ends their sessions; orders already placed carry on. Audited with the reason. Until ADM-API-2 lands: NOT_IMPLEMENTED.',
  })
  @ApiOkResponse({
    type: AdminCustomerResponseDto,
    description: 'The customer after it.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.NOT_IMPLEMENTED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  blockCustomer(
    @Param() params: IdParamDto,
    @Body() body: ReasonDto,
  ): Promise<AdminCustomerResponseDto> {
    return notImplemented('ADM-API-2', params, body);
  }

  @Post('customers/:id/unblock')
  @HttpCode(HttpStatus.OK)
  @ApiTags(API_TAGS.adminCustomers.name)
  @ApiOperation({
    operationId: 'adminUnblockCustomer',
    summary: 'Unblock a customer',
    description:
      'Admin dashboard. Audited. Until ADM-API-2 lands: NOT_IMPLEMENTED.',
  })
  @ApiOkResponse({
    type: AdminCustomerResponseDto,
    description: 'The customer after it.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.NOT_IMPLEMENTED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...ADMIN_AUTH_ERRORS,
  )
  unblockCustomer(
    @Param() params: IdParamDto,
  ): Promise<AdminCustomerResponseDto> {
    return notImplemented('ADM-API-2', params);
  }
}
