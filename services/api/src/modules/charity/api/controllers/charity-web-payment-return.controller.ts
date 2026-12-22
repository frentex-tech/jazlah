import { Controller, Get, Inject, Param, Post, Redirect } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { Public } from '@common/decorators/public.decorator';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { PaymentsConfig } from '@config/payments-config.type';
import { paymentsConfig } from '@config/payments.config';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { CharityWebPaymentReturnParamDto } from '../dto/charity-web-payment-return-param.dto';

/**
 * Browser return endpoint for web charity payments: redirects GET and POST
 * with 303 to the configured storefront result page without trusting any
 * provider fields or mutating state.
 */
@Public()
@ApiErrorResponses(
  ErrorCode.VALIDATION_FAILED,
  ErrorCode.RATE_LIMITED,
  ErrorCode.SERVICE_UNAVAILABLE,
)
@ApiTags(API_TAGS.webhooksPayments.name)
@Controller(
  'webhooks/payments/:provider/return/charity/:contributionId/web/:locale',
)
export class CharityWebPaymentReturnController {
  constructor(
    @Inject(paymentsConfig.KEY) private readonly config: PaymentsConfig,
  ) {}

  @Get()
  @ApiOperation({
    operationId: 'webhooksGetCharityPaymentReturn',
    summary: 'Return the browser to charity result',
    description:
      'Redirects to the configured localized charity result page. The customer must check the contribution through the authenticated API. Provider return fields are ignored.',
  })
  @ApiResponse({
    status: 303,
    headers: {
      Location: {
        description: 'Localized charity result URL.',
        schema: { type: 'string', format: 'uri' },
      },
    },
    description:
      'Continue to the storefront for authenticated contribution lookup.',
  })
  @Redirect(undefined, 303)
  get(@Param() params: CharityWebPaymentReturnParamDto) {
    if (!this.config.webBaseUrl)
      throw new AppError(ErrorCode.SERVICE_UNAVAILABLE);
    const locale = params.locale === 'en' ? 'en' : 'ar';
    const target = new URL(`/${locale}/charity/result`, this.config.webBaseUrl);
    target.searchParams.set('contributionId', params.contributionId);
    return { url: target.href };
  }

  @Post()
  @ApiOperation({
    operationId: 'webhooksPostCharityPaymentReturn',
    summary: 'Return the browser to charity result',
    description:
      'Redirects to the configured localized charity result page. The customer must check the contribution through the authenticated API. Provider return fields are ignored.',
  })
  @ApiResponse({
    status: 303,
    headers: {
      Location: {
        description: 'Localized charity result URL.',
        schema: { type: 'string', format: 'uri' },
      },
    },
    description:
      'Continue to the storefront for authenticated contribution lookup.',
  })
  @Redirect(undefined, 303)
  post(@Param() params: CharityWebPaymentReturnParamDto) {
    return this.get(params);
  }
}
