import type { OccasionAddressSnapshot } from '../occasion-address-snapshot.type';

/** A saved address of the fake: whose it is, what it says, whether it is covered. */
export type FakeOccasionAddress = Readonly<{
  userId: string;
  address: OccasionAddressSnapshot;
  isCovered: boolean;
}>;
