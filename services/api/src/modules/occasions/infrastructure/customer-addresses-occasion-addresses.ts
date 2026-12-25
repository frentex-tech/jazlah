import { Injectable } from '@nestjs/common';
import { CustomerAddressesService } from '@modules/customers';
import type { OccasionAddressSnapshot } from '../domain/occasion-address-snapshot.type';
import type { OccasionAddresses } from '../domain/ports/occasion-addresses.port';

/**
 * `OccasionAddresses` on the customers module's saved addresses (NOT_FOUND for another
 * customer's, coverage read each time). `text` is the address on one line: city,
 * district, street and building, the parts given, joined by «، ».
 */
@Injectable()
export class CustomerAddressesOccasionAddresses implements OccasionAddresses {
  constructor(private readonly addresses: CustomerAddressesService) {}

  async addressOf(
    userId: string,
    addressId: string,
  ): Promise<
    Readonly<{ address: OccasionAddressSnapshot; isCovered: boolean }>
  > {
    const found = await this.addresses.get(userId, addressId);
    const parts = [found.city, found.district, found.street, found.building];
    return {
      isCovered: found.isCovered,
      address: {
        label: found.label,
        city: found.city,
        district: found.district,
        street: found.street,
        building: found.building,
        text: parts
          .filter((part): part is string => part !== null && part !== '')
          .join('، '),
        latitude: found.location.latitude,
        longitude: found.location.longitude,
      },
    };
  }
}
