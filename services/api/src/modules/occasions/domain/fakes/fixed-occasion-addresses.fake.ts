import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { OccasionAddressSnapshot } from '../occasion-address-snapshot.type';
import type { OccasionAddresses } from '../ports/occasion-addresses.port';
import type { FakeOccasionAddress } from './fake-occasion-address.type';

/** OccasionAddresses from fixed addresses by id (unit tests only); another customer's is NOT_FOUND. */
export class FixedOccasionAddresses implements OccasionAddresses {
  constructor(readonly addresses: Record<string, FakeOccasionAddress> = {}) {}

  addressOf(
    userId: string,
    addressId: string,
  ): Promise<
    Readonly<{ address: OccasionAddressSnapshot; isCovered: boolean }>
  > {
    const found = this.addresses[addressId];
    if (found?.userId !== userId) {
      return Promise.reject(new AppError(ErrorCode.NOT_FOUND));
    }
    return Promise.resolve({
      address: found.address,
      isCovered: found.isCovered,
    });
  }
}
