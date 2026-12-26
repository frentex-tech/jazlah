/**
 * Chat's settings (chat.md §11): code constants, no admin setting in Part 4.
 *
 * - `allowPhoneNumbers`: phone numbers and links are allowed; nothing is checked or stripped (D7).
 * - `messagesPerMinute`: what one sender may send in 60 s, across all conversations (§5.7).
 * - `maxBodyLength`: a text or caption, in characters (§3.2).
 * - `pushBodyLength`: the characters of a text a push shows (§10).
 */
export const CHAT_SETTINGS = {
  allowPhoneNumbers: true,
  messagesPerMinute: 30,
  maxBodyLength: 2000,
  pushBodyLength: 100,
} as const;
