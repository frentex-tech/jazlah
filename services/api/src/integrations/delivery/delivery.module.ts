import { Module } from '@nestjs/common';
import { DELIVERY_PROVIDERS, type DeliveryProvider } from './delivery.port';
import { DeliveryProviderService } from './delivery.service';
import { ManualDeliveryProvider } from './providers/manual.provider';

@Module({
  providers: [
    {
      provide: DELIVERY_PROVIDERS,
      useFactory: (): readonly DeliveryProvider[] => [
        new ManualDeliveryProvider(),
      ],
    },
    DeliveryProviderService,
  ],
  exports: [DeliveryProviderService],
})
export class DeliveryIntegrationModule {}
