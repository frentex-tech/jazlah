// The arguments and results of the mail port and service, in our terms: no vendor field
// appears here.

import type { MailError } from './mail.errors';

/** One email to one recipient. */
export type MailMessage = Readonly<{
  /** The recipient's address. Never logged. */
  to: string;
  /** Never logged. */
  subject: string;
  /** The plain-text body. Never logged. */
  text: string;
  /** An HTML body, when the email has one; the text stays the fallback. */
  html?: string;
  /**
   * Makes a retried send of the same email a no-op at the provider (a queue job's
   * `buildJobId`, say); 1 to 256 characters. Omit for a one-off send.
   */
  idempotencyKey?: string;
}>;

/** An email a provider accepted. */
export type MailSent = Readonly<{
  /** The provider that accepted it (`log` when no key is set, `fake` in tests). */
  provider: string;
  /** The provider's id for the email. */
  messageId: string;
}>;

/**
 * Why sending failed, for logs and the fallback decision; clients see only the error
 * code.
 *
 * Retryable, so the next provider is tried:
 * - `unavailable`: unreachable, connection lost, or a 5xx.
 * - `timeout`: no answer within the provider timeout.
 * - `throttled`: the provider asked us to slow down.
 * - `unknown`: an error the provider's documentation does not list.
 *
 * Not retryable, so no other provider is tried:
 * - `invalid-message`: a recipient, subject or body the provider (or the service) refused.
 * - `sender-rejected`: the sender's domain is not verified with the provider.
 * - `provider-misconfigured`: the key is missing, invalid, restricted or suspended;
 *   logged at error.
 * - `quota-exceeded`: the account's daily or monthly quota is used up; logged at error.
 */
export type MailFailureReason =
  | 'provider-misconfigured'
  | 'unavailable'
  | 'timeout'
  | 'throttled'
  | 'unknown'
  | 'invalid-message'
  | 'sender-rejected'
  | 'quota-exceeded';

/** One provider's failed attempt, in MailNotSentError. */
export type MailProviderFailure = Readonly<{
  provider: string;
  error: MailError;
}>;
