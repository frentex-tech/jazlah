/** An uploaded file, as a message's image is checked against it. */
export type ChatMediaFile = Readonly<{
  id: string;
  ownerId: string | null;
  purpose: string;
  isReady: boolean;
}>;
