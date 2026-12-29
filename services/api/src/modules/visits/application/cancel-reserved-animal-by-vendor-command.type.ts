/** The vendor cancels an animal, with a note shown to the customer (animals.md §4.1). */
export type CancelReservedAnimalByVendorCommand = Readonly<{
  vendorId: string;
  /** The staff user cancelling it. */
  userId: string;
  animalId: string;
  note: string;
}>;
