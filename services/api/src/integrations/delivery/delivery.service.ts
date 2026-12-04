import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { DeliveryConfig } from '@config/delivery-config.type';
import { deliveryConfig } from '@config/delivery.config';
import { DELIVERY_PROVIDERS, type DeliveryProvider } from './delivery.port';

/** Active configuration selects only new shipments, never an existing shipment. */
@Injectable()
export class DeliveryProviderService {
  constructor(
    @Inject(deliveryConfig.KEY) private readonly config: DeliveryConfig,
    @Inject(DELIVERY_PROVIDERS)
    private readonly providers: readonly DeliveryProvider[],
  ) {}

  get activeProvider(): string {
    return this.config.activeProvider;
  }

  forProvider(name: string): DeliveryProvider {
    const provider = this.providers.find(
      (candidate) => candidate.name === name,
    );
    if (provider === undefined) throw new AppError(ErrorCode.NOT_FOUND);
    return provider;
  }
}
