/** An image in a transcript: a signed GET URL. */
export type TranscriptImage = Readonly<{
  url: string;
  expiresAt: Date;
  contentType: string | null;
}>;
