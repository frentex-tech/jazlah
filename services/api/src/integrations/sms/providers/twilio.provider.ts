import { Logger } from '@nestjs/common';
import { z } from 'zod';
import type { SmsConfig } from '@config/sms-config.type';
import { SmsError } from '../sms.errors';
import type { SmsPort } from '../sms.port';
import type { SmsMessage, SmsSent, SmsFailureReason } from '../sms.types';

/** One Programmable Messaging create call; acceptance is not proof of delivery. */
export class TwilioSmsProvider implements SmsPort {
  readonly name = 'twilio';
  private readonly logger = new Logger(TwilioSmsProvider.name);

  constructor(private readonly config: SmsConfig) {}

  async send(message: SmsMessage, signal: AbortSignal): Promise<SmsSent> {
    const { accountSid, authToken, messagingServiceSid, endpoint } =
      this.config.twilio;
    if (!accountSid || !authToken || !messagingServiceSid) {
      throw new SmsError('provider-misconfigured');
    }
    let response: Response;
    let payload: unknown;
    try {
      response = await fetch(
        `${endpoint}/Accounts/${accountSid}/Messages.json`,
        {
          method: 'POST',
          headers: {
            Authorization: `Basic ${Buffer.from(`${accountSid}:${authToken}`).toString('base64')}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: new URLSearchParams({
            To: message.to,
            Body: message.text,
            MessagingServiceSid: messagingServiceSid,
          }),
          signal,
          redirect: 'error',
        },
      );
      // Never retain a vendor message or transport exception: it may echo secrets or PII.
      payload = await response.json().catch((): undefined => undefined);
    } catch {
      throw new SmsError(signal.aborted ? 'timeout' : 'unavailable');
    }
    const parsed = z
      .object({
        sid: z
          .string()
          .regex(/^SM[0-9a-fA-F]{32}$/)
          .optional(),
        code: z.number().int().optional(),
        error_code: z.number().int().nullable().optional(),
      })
      .safeParse(payload);
    const code = parsed.success
      ? (parsed.data.code ?? parsed.data.error_code ?? undefined)
      : undefined;
    const sid = parsed.success ? parsed.data.sid : undefined;
    if (response.ok && sid && code === undefined) {
      return { provider: this.name, messageId: sid };
    }
    const reason = this.failureReason(response.status, code);
    const level = reason === 'provider-misconfigured' ? 'error' : 'warn';
    this.logger[level](
      { provider: this.name, messageId: sid, errorCode: code, reason },
      'Twilio SMS rejected',
    );
    throw new SmsError(reason);
  }

  /** Synchronous errors only; later delivery failures are inspected in Console. */
  private failureReason(
    status: number,
    code: number | undefined,
  ): SmsFailureReason {
    if (status === 401 || status === 403 || code === 20003)
      return 'provider-misconfigured';
    if (status === 429 || code === 20429) return 'throttled';
    if (status >= 500) return 'unavailable';
    if (
      code !== undefined &&
      [21211, 21614, 30003, 30005, 21610].includes(code)
    )
      return 'invalid-number';
    if (code !== undefined && [21408, 21606, 21612].includes(code))
      return 'sender-rejected';
    if (code === 30007) return 'invalid-message';
    return 'unknown';
  }
}
