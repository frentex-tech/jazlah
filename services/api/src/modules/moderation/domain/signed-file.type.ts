/** A private-bucket file as a short-lived signed URL, signed anew on every read. */
export type SignedFile = Readonly<{
  url: string;
  expiresAt: Date;
  contentType: string;
}>;
