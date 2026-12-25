import type { TranscriptImage } from './transcript-image.type';

/** A message as moderation reads it (chat.md §9). */
export type TranscriptMessage = Readonly<{
  id: string;
  senderId: string;
  type: 'text' | 'image';
  body: string | null;
  image: TranscriptImage | null;
  readAt: Date | null;
  createdAt: Date;
}>;
