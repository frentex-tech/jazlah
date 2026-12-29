/** An uploaded file offered as an animal's photo, as the media module reports it. */
export type ReservedAnimalPhotoFile = Readonly<{
  id: string;
  /** The user who uploaded it; null for a file without one. */
  ownerId: string | null;
  purpose: string;
  isReady: boolean;
}>;
