import { Logger } from '@nestjs/common';
import { z } from 'zod';
import type { MailConfig } from '@config/mail-config.type';
import { MailError } from '../mail.errors';
import type { MailPort } from '../mail.port';
import type { MailFailureReason, MailMessage, MailSent } from '../mail.types';

const SENT = z.object({ id: z.string().min(1) });

/**
 * ASSUMPTION: the error body carries the error type as `name` (`rate_limit_exceeded`).
 * Resend's errors page lists the names by status but not the body's field names; the
 * status alone still picks a safe reason when `name` is absent.
 */
const FAILED = z.object({ name: z.string() });

/**
 * One Resend send-email call (`POST /emails`, https://resend.com/docs/api-reference/emails/send-email):
 * Bearer key, JSON body `from`, `to`, `subject`, `text`, `html`, and `Idempotency-Key`
 * when the message has one. Acceptance (`{ id }`) is not proof of delivery. Errors are
 * mapped from https://resend.com/docs/api-reference/errors.
 */
export class ResendMailProvider implements MailPort {
  readonly name = 'resend';
  private readonly logger = new Logger(ResendMailProvider.name);

  constructor(private readonly config: MailConfig) {}

  async send(message: MailMessage, signal: AbortSignal): Promise<MailSent> {
    const { apiKey, endpoint } = this.config.resend;
    const { from } = this.config;
    if (apiKey === undefined || from === undefined) {
      throw new MailError('provider-misconfigured');
    }
    let response: Response;
    let payload: unknown;
    try {
      response = await fetch(`${endpoint}/emails`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          ...(message.idempotencyKey === undefined
            ? {}
            : { 'Idempotency-Key': message.idempotencyKey }),
        },
        body: JSON.stringify({
          from,
          to: [message.to],
          subject: message.subject,
          text: message.text,
          ...(message.html === undefined ? {} : { html: message.html }),
        }),
        signal,
        redirect: 'error',
      });
      // Never retain a vendor message or transport exception: it may echo the address.
      payload = await response.json().catch((): undefined => undefined);
    } catch {
      throw new MailError(signal.aborted ? 'timeout' : 'unavailable');
    }
    const sent = SENT.safeParse(payload);
    if (response.ok && sent.success) {
      return { provider: this.name, messageId: sent.data.id };
    }
    const failed = FAILED.safeParse(payload);
    const errorName = failed.success ? failed.data.name : undefined;
    const reason = failureReason(response.status, errorName);
    const level =
      reason === 'provider-misconfigured' || reason === 'quota-exceeded'
        ? 'error'
        : 'warn';
    this.logger[level](
      { provider: this.name, status: response.status, errorName, reason },
      'Resend email rejected',
    );
    throw new MailError(reason);
  }
}

/** The reason of a refused send, from its status and documented error name. */
function failureReason(
  status: number,
  name: string | undefined,
): MailFailureReason {
  if (status >= 500) return 'unavailable';
  if (status === 429) {
    return name === 'daily_quota_exceeded' || name === 'monthly_quota_exceeded'
      ? 'quota-exceeded'
      : 'throttled';
  }
  // Another send with the same Idempotency-Key is still in progress.
  if (status === 409 && name === 'concurrent_idempotent_requests')
    return 'throttled';
  if (status === 401) return 'provider-misconfigured';
  if (status === 403) {
    // A `validation_error` on 403 is the sender: domain not verified, or test-only sends.
    return name === 'validation_error'
      ? 'sender-rejected'
      : 'provider-misconfigured';
  }
  if (status === 400 || status === 409 || status === 422)
    return 'invalid-message';
  return 'unknown';
}
