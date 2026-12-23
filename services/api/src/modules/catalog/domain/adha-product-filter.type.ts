/** Which Eid al-Adha products to read: of one vendor, with these ids, or every one. */
export type AdhaProductFilter = Readonly<{
  vendorId?: string | undefined;
  productIds?: readonly string[] | undefined;
}>;
