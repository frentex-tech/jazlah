import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { ManualDeliveryProvider } from './manual.provider';
import type { DeliveryProvider } from '../delivery.port';

describe('ManualDeliveryProvider', () => {
  const provider: DeliveryProvider = new ManualDeliveryProvider();

  it('creates without an external identifier and keeps status in the local database', async () => {
    await expect(
      provider.createShipment({
        shipmentId: 'shipment',
        orderId: 'order',
        pickupPoint: {
          kind: 'vendor',
          id: 'vendor',
          name: 'Store',
          phone: null,
          latitude: null,
          longitude: null,
          address: null,
        },
        deliveryAddress: {
          name: 'Customer',
          phone: '+966500000001',
          latitude: 21.4,
          longitude: 39.8,
          city: null,
          district: null,
          street: null,
          building: null,
          instructions: null,
        },
        codAmountHalalas: 1001,
      }),
    ).resolves.toEqual({ externalId: null });
    await expect(provider.getStatus('shipment', null)).resolves.toBeNull();
    await expect(
      provider.cancelShipment('shipment', null),
    ).resolves.toBeUndefined();
  });

  it('never accepts a webhook, even one naming a valid local shipment', () => {
    const body = Buffer.from('{"shipmentId":"shipment","status":"delivered"}');
    expect(provider.verifyWebhook({}, body)).toBe(false);
    expect(() => provider.parseWebhook(body)).toThrow(
      new AppError(ErrorCode.BAD_REQUEST),
    );
  });
});
