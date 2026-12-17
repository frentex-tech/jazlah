import { Controller, Get, Post, Inject, Param, Redirect } from '@nestjs/common';
import { ApiResponse, ApiTags, ApiOperation, ApiParam } from '@nestjs/swagger';
import { Public } from '@common/decorators/public.decorator';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { paymentsConfig } from '@config/payments.config';
import type { PaymentsConfig } from '@config/payments-config.type';

import { API_TAGS } from '@infra/api-docs/api-tags.constants';

@Public()
@ApiParam({ name: 'provider', type: String })
@ApiTags(API_TAGS.webhooksPayments.name)
@Controller('webhooks/payments/:provider/return/:orderId/web/:locale')
export class WebPaymentReturnController {
  constructor(
    @Inject(paymentsConfig.KEY) private readonly config: PaymentsConfig,
  ) {}

  @Get()
  @ApiOperation({
    operationId: 'webhooksGetPaymentReturn',
    summary: 'Return the browser to checkout',
  })
  @ApiResponse({
    status: 303,
    description: 'Continue to the storefront for authenticated order lookup.',
  })
  @Redirect(undefined, 303)
  get(@Param('orderId') orderId: string, @Param('locale') locale: string) {
    if (!this.config.webBaseUrl)
      throw new AppError(ErrorCode.SERVICE_UNAVAILABLE);
    const target = new URL(
      '/' + (locale === 'en' ? 'en' : 'ar') + '/checkout/result',
      this.config.webBaseUrl,
    );
    target.searchParams.set('orderId', orderId);
    return { url: target.href };
  }

  @Post()
  @ApiOperation({
    operationId: 'webhooksPostPaymentReturn',
    summary: 'Return the browser to checkout',
  })
  @ApiResponse({
    status: 303,
    description: 'Continue to the storefront for authenticated order lookup.',
  })
  @Redirect(undefined, 303)
  post(@Param('orderId') orderId: string, @Param('locale') locale: string) {
    return this.get(orderId, locale);
  }
}
