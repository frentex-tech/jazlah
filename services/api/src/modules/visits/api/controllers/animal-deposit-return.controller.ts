import { Controller, Get, Inject, Param, Post, Redirect } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { ApiErrorResponses } from '@common/decorators/api-error-responses.decorator';
import { Public } from '@common/decorators/public.decorator';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { PaymentsConfig } from '@config/payments-config.type';
import { paymentsConfig } from '@config/payments.config';
import { API_TAGS } from '@infra/api-docs/api-tags.constants';
import { AnimalDepositReturnParamDto } from '../dto/animal-deposit-return-param.dto';

const RESULT = {
  status: 303,
  headers: {
    Location: {
      description: 'Localized reserved animal result URL.',
      schema: { type: 'string', format: 'uri' },
    },
  },
  description:
    'Continue to the storefront for the authenticated reserved animal lookup.',
} as const;

/**
 * Browser return endpoint for web animal deposit payments, as visits': redirects GET and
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
@Controller('webhooks/payments/:provider/return/animal/:animalId/web/:locale')
export class AnimalDepositReturnController {
  constructor(
    @Inject(paymentsConfig.KEY) private readonly config: PaymentsConfig,
  ) {}

  @Get()
  @ApiOperation({
    operationId: 'webhooksGetAnimalDepositReturn',
    summary: 'Return the browser to the reserved animal result',
    description:
      'Redirects to the configured localized reserved animal result page. The customer checks the animal through the authenticated API. Provider return fields are ignored.',
  })
  @ApiResponse(RESULT)
  @Redirect(undefined, 303)
  get(@Param() params: AnimalDepositReturnParamDto) {
    if (!this.config.webBaseUrl)
      throw new AppError(ErrorCode.SERVICE_UNAVAILABLE);
    const locale = params.locale === 'en' ? 'en' : 'ar';
    const target = new URL(`/${locale}/animals/result`, this.config.webBaseUrl);
    target.searchParams.set('animalId', params.animalId);
    return { url: target.href };
  }

  @Post()
  @ApiOperation({
    operationId: 'webhooksPostAnimalDepositReturn',
    summary: 'Return the browser to the reserved animal result',
    description:
      'Redirects to the configured localized reserved animal result page. The customer checks the animal through the authenticated API. Provider return fields are ignored.',
  })
  @ApiResponse(RESULT)
  @Redirect(undefined, 303)
  post(@Param() params: AnimalDepositReturnParamDto) {
    return this.get(params);
  }
}
