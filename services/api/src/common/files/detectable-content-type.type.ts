/** A content type `detectContentType` can recognise from a file's first bytes. */
export type DetectableContentType =
  | 'image/jpeg'
  | 'image/png'
  | 'image/webp'
  | 'application/pdf'
  | 'video/mp4'
  | 'video/quicktime'
  | 'image/heic';
