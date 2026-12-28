/** One of the vendor's animals: NOT_FOUND for another vendor's (animals.md §4.1). */
export type VendorAnimalRef = Readonly<{
  vendorId: string;
  animalId: string;
}>;
