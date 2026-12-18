/** An uploaded file offered as proof, as the media module sees it. */
export type CharityProofFile = Readonly<{
  id: string;
  purpose: string;
  isReady: boolean;
  /** Null until the file is ready. */
  contentType: string | null;
  /** Null unless the file is ready and public. */
  url: string | null;
}>;
