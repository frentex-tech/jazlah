import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { PaymentsConfig } from '@config/payments-config.type';
import { paymentsConfig } from '@config/payments.config';
import { PAYMENT_PROVIDERS, type PaymentProvider } from './payment.port';
import type { PaymentProviderName } from './payment.types';

/** Only selection for new attempts depends on the active provider. */
@Injectable()
export class PaymentProviderService {
  constructor(
    @Inject(paymentsConfig.KEY) private readonly config: PaymentsConfig,
    @Inject(PAYMENT_PROVIDERS)
    private readonly providers: readonly PaymentProvider[],
  ) {}

  get activeProvider(): PaymentProviderName | undefined {
    return this.config.activeProvider;
  }

  forProvider(name: string): PaymentProvider {
    const provider = this.providers.find(
      (candidate) => candidate.name === name,
    );
    if (provider === undefined) throw new AppError(ErrorCode.NOT_FOUND);
    return provider;
  }
}
