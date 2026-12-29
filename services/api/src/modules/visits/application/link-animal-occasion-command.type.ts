/** The customer links a paid-deposit animal to an open occasion request (animals.md §4.4). */
export type LinkAnimalOccasionCommand = Readonly<{
  userId: string;
  animalId: string;
  occasionRequestId: string;
}>;
