import type { OccasionAddressSnapshot } from '../occasion-address-snapshot.type';

export const OCCASION_ADDRESSES = Symbol('OCCASION_ADDRESSES');

/** The customer's saved addresses (customers module). */
export interface OccasionAddresses {
  /** The address as it is now, and whether a coverage zone covers it; NOT_FOUND when it is not one of theirs. */
  addressOf(
    userId: string,
    addressId: string,
  ): Promise<
    Readonly<{ address: OccasionAddressSnapshot; isCovered: boolean }>
  >;
}
