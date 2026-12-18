import { randomUUID } from 'node:crypto';
import { Logger } from '@nestjs/common';
import type { MailPort } from '../mail.port';
import type { MailMessage, MailSent } from '../mail.types';

/**
 * Sends nothing: used while no mail key is set (RESEND_API_KEY), in every environment,
 * so features can call the mail service before the account exists. Logs that an email
 * was skipped, with an id, never the recipient, subject or body (they may carry
 * personal data or codes). It never fails.
 */
export class LogMailProvider implements MailPort {
  readonly name = 'log';
  private readonly logger = new Logger(LogMailProvider.name);

  send(message: MailMessage): Promise<MailSent> {
    const messageId = `log-${randomUUID()}`;
    this.logger.warn(
      { messageId, hasHtml: message.html !== undefined },
      'Email not sent: RESEND_API_KEY is not set',
    );
    return Promise.resolve({ provider: this.name, messageId });
  }
}
