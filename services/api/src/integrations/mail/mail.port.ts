import type { MailMessage, MailSent } from './mail.types';

/**
 * The injection token of the mail providers: an array of MailPort, in the order the
 * service tries them (today one: the configured vendor, or the log when it has no key).
 */
export const MAIL_PORTS = Symbol('MAIL_PORTS');

/**
 * What the API needs from an email vendor, and nothing more: send one email to one
 * address. No bulk sending, scheduling or templates. Inject the MailService rather than
 * the port, unless you are a provider's test.
 */
export interface MailPort {
  /** The provider's name, for logs. */
  readonly name: string;

  /**
   * Sends `message` once, from the configured sender. Resolves when the provider accepted it; rejects
   * with a MailError whose reason the provider mapped from the vendor's documented
   * error. Never retries and knows nothing of other providers. `signal` aborts when the
   * service stops waiting: pass it to the HTTP call.
   */
  send(message: MailMessage, signal: AbortSignal): Promise<MailSent>;
}
