import type { SignedFile } from './signed-file.type';

/** One message of a transcript, chat.md's §9 shape. */
export type TranscriptMessage = Readonly<{
  id: string;
  senderId: string;
  type: 'text' | 'image';
  body: string | null;
  image: SignedFile | null;
  readAt: Date | null;
  createdAt: Date;
}>;
