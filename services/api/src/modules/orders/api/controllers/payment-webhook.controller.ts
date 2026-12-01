import {
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Req,
} from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { Public } from '@common/decorators/public.decorator';
import { ErrorCode } from '@common/errors/error-code.enum';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { RateLimit } from '@infra/rate-limit/rate-limit.decorator';
import {
  PaymentProviderParamDto,
  PaymentWebhookAckResponseDto,
} from '@modules/payments';
import { ReceivePaymentWebhookUseCase } from '../../application/receive-payment-webhook.use-case';

/**
 * Payment callbacks are verified before any write and recorded once per provider event ID.
 */
@Public()
@Controller('webhooks/payments')
export class PaymentWebhooksController {
  constructor(private readonly receive: ReceivePaymentWebhookUseCase) {}

  @Post(':provider')
  @RateLimit({
    name: 'payment-webhook',
    limit: 60,
    windowMs: 60_000,
    failClosed: true,
  })
  @HttpCode(HttpStatus.OK)
  @ApiTags(API_TAGS.webhooksPayments.name)
  @ApiOperation({
    operationId: 'webhooksReceivePaymentEvent',
    summary: 'A payment provider’s event',
    description:
      'Called by the payment provider. A verified capture confirms its order. A capture on an order already paid or cancelled is refunded in full and alerted. UNAUTHORIZED for a missing or wrong signature; NOT_FOUND for an unknown provider or attempt. The body is the provider’s own.',
  })
  @ApiOkResponse({
    type: PaymentWebhookAckResponseDto,
    description: 'The event was recorded.',
  })
  @ApiErrorResponses(
    ErrorCode.VALIDATION_FAILED,
    ErrorCode.UNAUTHORIZED,
    ErrorCode.NOT_FOUND,
    ErrorCode.TRANSACTION_CONFLICT,
    ErrorCode.SERVICE_UNAVAILABLE,
    ErrorCode.RATE_LIMITED,
  )
  async receivePaymentEvent(
    @Param() params: PaymentProviderParamDto,
    @Req() request: Request<Record<string, string>, unknown, unknown>,
  ): Promise<PaymentWebhookAckResponseDto> {
    await this.receive.execute(
      params.provider,
      request.headers,
      Buffer.isBuffer(request.body) ? request.body : Buffer.alloc(0),
    );
    return { received: true };
  }
}
