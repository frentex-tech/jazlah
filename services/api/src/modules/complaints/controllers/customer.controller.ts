import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiHeader,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { CUSTOMER_AUTH_ERRORS } from '@common/decorators/customer-auth-errors.constants';
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { BEARER_AUTH_SCHEME } from '@common/decorators/bearer-auth.constants';
import { ErrorCode } from '@common/errors/error-code.enum';
import { notImplemented } from '@common/errors/not-implemented';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { ComplaintPageResponseDto } from '../dto/complaint-page-response.dto';
import { ComplaintResponseDto } from '../dto/complaint-response.dto';
import { CreateComplaintDto } from '../dto/create-complaint.dto';
import { IdParamDto } from '@common/dto/id-param.dto';
import { PageQueryDto } from '@common/dto/page-query.dto';
import { IdempotencyKey } from '@common/decorators/idempotency-key.decorator';

/**
 * The customer’s complaints about received orders (CAN-API-1). Every operation answers NOT_IMPLEMENTED (501) until its task lands; the shapes are the contract.
 */
@ApiBearerAuth(BEARER_AUTH_SCHEME)
@Controller('customer')
export class CustomerComplaintsController {
  @Post('orders/:id/complaints')
  @ApiTags(API_TAGS.customerComplaints.name)
  @ApiOperation({
    operationId: 'customerCreateComplaint',
    summary: 'Complain about an order',
    description:
      'Customer app, order screen «عندي مشكلة»: within the complaint window after the order was delivered or collected (COMPLAINT_WINDOW_CLOSED after it, or before delivery). NOT_FOUND for an order that is not the customer’s. FEATURE_DISABLED while `features.complaints` is off. Until CAN-API-1 lands: NOT_IMPLEMENTED.',
  })
  @ApiHeader({
    name: 'Idempotency-Key',
    required: true,
    description:
      'A UUID made once per attempt and sent again on a retry of it: the same key with the same body answers the first complaint. A different body gives IDEMPOTENCY_KEY_REUSED. Missing or not a UUID: VALIDATION_FAILED on `Idempotency-Key`.',
    schema: {
      type: 'string',
      format: 'uuid',
      example: '3c1f8e2a-5b7d-4c9e-a1f0-6d2b8c4e7a90',
    },
  })
  @ApiCreatedResponse({
    type: ComplaintResponseDto,
    description: 'The complaint.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.COMPLAINT_WINDOW_CLOSED,
    ErrorCode.IDEMPOTENCY_KEY_REUSED,
    ErrorCode.MEDIA_NOT_FOUND,
    ErrorCode.MEDIA_NOT_READY,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.NOT_IMPLEMENTED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...CUSTOMER_AUTH_ERRORS,
  )
  createComplaint(
    @Param() params: IdParamDto,
    @IdempotencyKey() idempotencyKey: string,
    @Body() body: CreateComplaintDto,
  ): Promise<ComplaintResponseDto> {
    return notImplemented('CAN-API-1', params, idempotencyKey, body);
  }

  @Get('complaints')
  @ApiTags(API_TAGS.customerComplaints.name)
  @ApiOperation({
    operationId: 'customerListComplaints',
    summary: 'My complaints',
    description:
      'Customer app, complaints list, newest first. FEATURE_DISABLED while `features.complaints` is off. Until CAN-API-1 lands: NOT_IMPLEMENTED.',
  })
  @ApiOkResponse({ type: ComplaintPageResponseDto, description: 'One page.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.NOT_IMPLEMENTED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...CUSTOMER_AUTH_ERRORS,
  )
  listComplaints(
    @Query() query: PageQueryDto,
  ): Promise<ComplaintPageResponseDto> {
    return notImplemented('CAN-API-1', query);
  }

  @Get('complaints/:id')
  @ApiTags(API_TAGS.customerComplaints.name)
  @ApiOperation({
    operationId: 'customerGetComplaint',
    summary: 'One of my complaints',
    description:
      'Customer app, complaint detail. NOT_FOUND for another customer’s. FEATURE_DISABLED while `features.complaints` is off. Until CAN-API-1 lands: NOT_IMPLEMENTED.',
  })
  @ApiOkResponse({ type: ComplaintResponseDto, description: 'The complaint.' })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.NOT_FOUND,
    ErrorCode.FEATURE_DISABLED,
    ErrorCode.NOT_IMPLEMENTED,
    ErrorCode.SERVICE_UNAVAILABLE,
    ...CUSTOMER_AUTH_ERRORS,
  )
  getComplaint(@Param() params: IdParamDto): Promise<ComplaintResponseDto> {
    return notImplemented('CAN-API-1', params);
  }
}
