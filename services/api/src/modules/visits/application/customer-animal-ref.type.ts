/** One of the customer's animals: NOT_FOUND for another customer's (animals.md §4.2). */
export type CustomerAnimalRef = Readonly<{
  userId: string;
  animalId: string;
}>;
