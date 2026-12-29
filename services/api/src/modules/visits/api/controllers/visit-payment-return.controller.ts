import { Controller, Get, Inject, Param, Post, Redirect } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { Public } from '@common/decorators/public.decorator';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { PaymentsConfig } from '@config/payments-config.type';
import { paymentsConfig } from '@config/payments.config';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { VisitPaymentReturnParamDto } from '../dto/visit-payment-return-param.dto';

const RESULT = {
  status: 303,
  headers: {
    Location: {
      description: 'Localized visit booking result URL.',
      schema: { type: 'string', format: 'uri' },
    },
  },
  description:
    'Continue to the storefront for the authenticated booking lookup.',
} as const;

/**
 * Browser return endpoint for web visit fee payments, as charity's: redirects GET and
 * POST with 303 to the storefront's result page without trusting any provider field or
 * changing anything.
 */
@Public()
@ApiErrorResponses(
  ErrorCode.VALIDATION_FAILED,
  ErrorCode.RATE_LIMITED,
  ErrorCode.SERVICE_UNAVAILABLE,
)
@ApiTags(API_TAGS.webhooksPayments.name)
@Controller('webhooks/payments/:provider/return/visit/:bookingId/web/:locale')
export class VisitPaymentReturnController {
  constructor(
    @Inject(paymentsConfig.KEY) private readonly config: PaymentsConfig,
  ) {}

  @Get()
  @ApiOperation({
    operationId: 'webhooksGetVisitPaymentReturn',
    summary: 'Return the browser to the visit booking result',
    description:
      'Redirects to the configured localized visit result page. The customer checks the booking through the authenticated API. Provider return fields are ignored.',
  })
  @ApiResponse(RESULT)
  @Redirect(undefined, 303)
  get(@Param() params: VisitPaymentReturnParamDto) {
    if (!this.config.webBaseUrl)
      throw new AppError(ErrorCode.SERVICE_UNAVAILABLE);
    const locale = params.locale === 'en' ? 'en' : 'ar';
    const target = new URL(`/${locale}/visits/result`, this.config.webBaseUrl);
    target.searchParams.set('bookingId', params.bookingId);
    return { url: target.href };
  }

  @Post()
  @ApiOperation({
    operationId: 'webhooksPostVisitPaymentReturn',
    summary: 'Return the browser to the visit booking result',
    description:
      'Redirects to the configured localized visit result page. The customer checks the booking through the authenticated API. Provider return fields are ignored.',
  })
  @ApiResponse(RESULT)
  @Redirect(undefined, 303)
  post(@Param() params: VisitPaymentReturnParamDto) {
    return this.get(params);
  }
}
