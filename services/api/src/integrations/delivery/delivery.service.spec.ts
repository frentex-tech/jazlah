import { AppError } from '@common/errors/app-error';
import type { DeliveryConfig } from '@config/delivery-config.type';
import { ErrorCode } from '@common/errors/error-code.enum';
import { DeliveryProviderService } from './delivery.service';
import { FakeDeliveryProvider } from './testing';

describe('DeliveryProviderService', () => {
  it('routes later operations to the stored provider after active provider changes', async () => {
    const config: DeliveryConfig = { activeProvider: 'original' };
    const original = new FakeDeliveryProvider('original');
    const next = new FakeDeliveryProvider('next');
    const service = new DeliveryProviderService(config, [original, next]);
    expect(service.activeProvider).toBe('original');
    const storedProvider = service.activeProvider;
    original.statuses.set('shipment', 'in_transit');
    config.activeProvider = 'next';
    expect(service.activeProvider).toBe('next');
    await expect(
      service.forProvider(storedProvider).getStatus('shipment', 'external'),
    ).resolves.toBe('in_transit');
    await service
      .forProvider(storedProvider)
      .cancelShipment('shipment', 'external');
    expect(original.statusQueries).toEqual(['shipment']);
    expect(original.cancellations).toEqual(['shipment']);
    expect(next.statusQueries).toEqual([]);
    expect(next.cancellations).toEqual([]);
  });

  it('does not substitute the active provider for an unknown recorded provider', () => {
    const next = new FakeDeliveryProvider('next');
    const service = new DeliveryProviderService({ activeProvider: 'next' }, [
      next,
    ]);
    expect(() => service.forProvider('removed')).toThrow(
      new AppError(ErrorCode.NOT_FOUND),
    );
    expect(next.creates).toEqual([]);
  });

  it('does not fail over when the selected provider fails', async () => {
    const original = new FakeDeliveryProvider('original');
    const next = new FakeDeliveryProvider('next');
    const service = new DeliveryProviderService(
      { activeProvider: 'original' },
      [original, next],
    );
    original.failure = new Error('unavailable');
    await expect(
      service.forProvider('original').cancelShipment('shipment', 'external'),
    ).rejects.toThrow('unavailable');
    expect(next.cancellations).toEqual([]);
  });
});
