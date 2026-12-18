import { Inject, Injectable, Logger } from '@nestjs/common';
import { withTimeout } from '@common/async/with-timeout';
import { TimeoutError } from '@common/async/timeout.error';
import { mailConfig } from '@config/mail.config';
import type { MailConfig } from '@config/mail-config.type';
import { MAIL_PORTS, type MailPort } from './mail.port';
import {
  MailConfigurationError,
  MailError,
  MailNotSentError,
} from './mail.errors';
import type { MailMessage, MailProviderFailure, MailSent } from './mail.types';

/** One address, no display name: what a recipient must look like. */
const ADDRESS = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/u;

/**
 * What the rest of the API calls to send an email. Copies the sms service's ordered
 * fallback (`.claude/rules/integrations.md`, "Mail, SMS, push"):
 *
 * - A recipient that is not one address, or an empty subject or text, is refused
 *   (MailError `invalid-message`) before any provider is called.
 * - Providers are tried in order, each call bounded by the provider timeout. A
 *   retryable failure moves to the next provider; a non-retryable one stops. When none
 *   sent it, MailNotSentError carries every attempt.
 * - The log names the provider and the message id, never the recipient, subject or body.
 */
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  constructor(
    @Inject(MAIL_PORTS) private readonly providers: readonly MailPort[],
    @Inject(mailConfig.KEY) private readonly config: MailConfig,
  ) {
    if (providers.length === 0) {
      throw new MailConfigurationError('the mail integration has no provider');
    }
  }

  /** Sends one email, trying each provider in order until one accepts it. */
  async send(message: MailMessage): Promise<MailSent> {
    if (
      !ADDRESS.test(message.to) ||
      message.subject.trim() === '' ||
      message.text.trim() === ''
    ) {
      throw new MailError('invalid-message');
    }
    const failures: MailProviderFailure[] = [];
    for (const provider of this.providers) {
      try {
        const sent = await this.attempt(provider, message);
        this.logger.log(
          { provider: sent.provider, messageId: sent.messageId },
          'Email sent',
        );
        return sent;
      } catch (error) {
        const failure = toMailError(error);
        failures.push({ provider: provider.name, error: failure });
        const level =
          failure.reason === 'provider-misconfigured' ||
          failure.reason === 'quota-exceeded'
            ? 'error'
            : 'warn';
        this.logger[level](
          {
            provider: provider.name,
            reason: failure.reason,
            retryable: failure.retryable,
            err: failure,
          },
          'Mail provider failed',
        );
        if (!failure.retryable) {
          break;
        }
      }
    }
    throw new MailNotSentError(failures);
  }

  /** One provider call, bounded; on timeout its signal aborts so its request stops. */
  private async attempt(
    provider: MailPort,
    message: MailMessage,
  ): Promise<MailSent> {
    const controller = new AbortController();
    try {
      return await withTimeout(
        provider.send(message, controller.signal),
        this.config.providerTimeoutMs,
      );
    } finally {
      controller.abort();
    }
  }
}

/** A provider's failure as a MailError: a timeout, or `unknown` for anything unmapped. */
function toMailError(error: unknown): MailError {
  if (error instanceof MailError) {
    return error;
  }
  if (error instanceof TimeoutError) {
    return new MailError('timeout', { cause: error });
  }
  return new MailError('unknown', { cause: error });
}
