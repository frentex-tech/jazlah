/** What the vendor enters to register an animal from a booking (animals.md §4.1). */
export type RegisterReservedAnimalCommand = Readonly<{
  vendorId: string;
  /** The staff user registering it. */
  userId: string;
  bookingId: string;
  productId: string;
  sizeId: string;
  tagNumber: string;
  weightKg: number | null;
  ageMonths: number | null;
  photoMediaId: string | null;
  agreedPriceHalalas: number;
  depositHalalas: number;
}>;
