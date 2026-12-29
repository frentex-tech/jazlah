/** Facts outside the animal that `link_occasion` needs (animals.md §2.2, D7, C11, A2). */
export type ReservedAnimalActionContext = Readonly<{
  vendorIsPlatform: boolean;
  occasionsFlagOn: boolean;
  /** The customer has a `needs_quote` request with no animal linked. */
  hasLinkableOccasionRequest: boolean;
}>;
