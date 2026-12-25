import { occasionTestKit } from '../application/occasion-test-kit.fake';
import type { OccasionAddressSnapshot } from '../domain/occasion-address-snapshot.type';
import { toOccasionOrderAddress } from './to-occasion-order-address';

const parts = {
  label: 'البيت',
  city: 'الرياض',
  district: 'الملقا',
  text: 'الرياض، الملقا، شارع الأمير، مبنى 12',
  latitude: 24.8,
  longitude: 46.6,
};

async function addressOf(address: OccasionAddressSnapshot | null) {
  const request = await occasionTestKit().seed();
  return toOccasionOrderAddress({ ...request, address });
}

describe('toOccasionOrderAddress', () => {
  it('puts each part in its own field once (QA N-8)', async () => {
    const order = await addressOf({
      ...parts,
      street: 'شارع الأمير',
      building: 'مبنى 12',
    });
    expect(order).toMatchObject({
      label: 'البيت',
      location: { latitude: 24.8, longitude: 46.6 },
      city: 'الرياض',
      district: 'الملقا',
      street: 'شارع الأمير',
      building: 'مبنى 12',
      shortNationalAddress: null,
    });
    const joined = [
      order?.district,
      order?.street,
      order?.building,
      order?.city,
    ]
      .filter(Boolean)
      .join('، ');
    expect(joined.split('الرياض')).toHaveLength(2);
    expect(joined.split('الملقا')).toHaveLength(2);
  });

  it('keeps a missing street or building null', async () => {
    expect(
      await addressOf({ ...parts, street: null, building: null }),
    ).toMatchObject({ street: null, building: null, city: 'الرياض' });
  });

  it('gives an older snapshot its one-line text as the street, with no city or district to repeat', async () => {
    expect(await addressOf(parts)).toMatchObject({
      city: null,
      district: null,
      street: 'الرياض، الملقا، شارع الأمير، مبنى 12',
      building: null,
    });
  });

  it('is null for pickup', async () => {
    expect(await addressOf(null)).toBeNull();
  });
});
