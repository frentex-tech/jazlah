import type { ChatLanguage } from './chat-language.type';

/** A user as chat sees one: name, account state and app language. */
export type ChatParticipant = Readonly<{
  userId: string;
  /** The customer profile's full name; null when none was given. */
  name: string | null;
  /** True when an admin disabled the account. */
  disabled: boolean;
  language: ChatLanguage;
}>;
