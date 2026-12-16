import { Inject, Injectable, Logger } from '@nestjs/common';
import { z } from 'zod';
import { TimeoutError } from '@common/async/timeout.error';
import { withTimeout } from '@common/async/with-timeout';
import { maskPhoneNumber } from '@common/phone/mask-phone-number';
import { normalizeSaudiMobileNumber } from '@common/phone/normalize-saudi-mobile-number';
import { smsConfig } from '@config/sms.config';
import type { SmsConfig } from '@config/sms-config.type';
import type {
  OtpVerifyCheckOutcome,
  OtpVerifyCheckRequest,
  OtpVerifyPort,
  OtpVerifyStartRequest,
} from '../otp-verify.port';
import { SmsError } from '../sms.errors';
import type { SmsFailureReason } from '../sms.types';

const verifyResponseSchema = z.object({
  sid: z
    .string()
    .regex(/^VE[0-9a-fA-F]{32}$/)
    .optional(),
  status: z.string().optional(),
  code: z.number().int().optional(),
});

/**
 * Twilio Verify v2 adapter for customer OTP delivery and code checking.
 * Uses plain HTTPS (`fetch`) bounded by `SMS_PROVIDER_TIMEOUT_MS`; never logs
 * codes, tokens or full phone numbers.
 */
@Injectable()
export class TwilioVerifyProvider implements OtpVerifyPort {
  private readonly logger = new Logger(TwilioVerifyProvider.name);

  constructor(@Inject(smsConfig.KEY) private readonly config: SmsConfig) {}

  async start(request: OtpVerifyStartRequest): Promise<void> {
    const to = normalizeSaudiMobileNumber(request.to);
    if (to === null) {
      throw new SmsError('invalid-number');
    }
    const { response, parsed } = await this.post(
      'Verifications',
      new URLSearchParams({
        To: to,
        Channel: 'sms',
        Locale: request.locale,
      }),
    );
    const sid = parsed?.sid;
    const status = parsed?.status;
    const code = parsed?.code;

    if (response.ok && status === 'pending' && code === undefined) {
      this.logger.log(
        { to: maskPhoneNumber(to), verificationSid: sid },
        'Twilio Verify started',
      );
      return;
    }

    const reason = this.failureReason(response.status, code);
    const level = reason === 'provider-misconfigured' ? 'error' : 'warn';
    this.logger[level](
      {
        to: maskPhoneNumber(to),
        verificationSid: sid,
        errorCode: code,
        reason,
      },
      'Twilio Verify start rejected',
    );
    throw new SmsError(reason);
  }

  async check(request: OtpVerifyCheckRequest): Promise<OtpVerifyCheckOutcome> {
    const to = normalizeSaudiMobileNumber(request.to);
    if (to === null) {
      throw new SmsError('invalid-number');
    }
    const { response, parsed } = await this.post(
      'VerificationCheck',
      new URLSearchParams({
        To: to,
        Code: request.code,
      }),
    );
    const status = parsed?.status;
    const code = parsed?.code;

    if (response.ok && code === undefined) {
      if (status === 'approved') {
        return 'approved';
      }
      if (
        status === 'pending' ||
        status === 'denied' ||
        status === 'canceled'
      ) {
        return 'denied';
      }
      if (status === 'expired' || status === 'max_attempts_reached') {
        return 'expired';
      }
    }

    if (
      response.status === 404 ||
      code === 20404 ||
      code === 60202 ||
      code === 60203
    ) {
      return 'expired';
    }

    const reason = this.failureReason(response.status, code);
    const level = reason === 'provider-misconfigured' ? 'error' : 'warn';
    this.logger[level](
      { to: maskPhoneNumber(to), errorCode: code, reason },
      'Twilio Verify check failed',
    );
    throw new SmsError(reason);
  }

  private async post(
    resource: 'Verifications' | 'VerificationCheck',
    body: URLSearchParams,
  ): Promise<{
    response: Response;
    parsed: z.infer<typeof verifyResponseSchema> | undefined;
  }> {
    const { accountSid, authToken, verifyServiceSid, verifyEndpoint } =
      this.config.twilio;
    if (!accountSid || !authToken || !verifyServiceSid) {
      throw new SmsError('provider-misconfigured');
    }
    const controller = new AbortController();
    let response: Response;
    let payload: unknown;
    try {
      response = await withTimeout(
        fetch(`${verifyEndpoint}/Services/${verifyServiceSid}/${resource}`, {
          method: 'POST',
          headers: {
            Authorization: `Basic ${Buffer.from(`${accountSid}:${authToken}`).toString('base64')}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body,
          signal: controller.signal,
          redirect: 'error',
        }),
        this.config.providerTimeoutMs,
      );
      // Never retain a vendor message or transport exception: it may echo secrets or PII.
      payload = await response.json().catch((): undefined => undefined);
    } catch (error) {
      if (error instanceof TimeoutError || controller.signal.aborted) {
        throw new SmsError('timeout');
      }
      throw new SmsError('unavailable');
    } finally {
      controller.abort();
    }
    const result = verifyResponseSchema.safeParse(payload);
    return { response, parsed: result.success ? result.data : undefined };
  }

  private failureReason(
    status: number,
    code: number | undefined,
  ): SmsFailureReason {
    if (status === 401 || status === 403 || code === 20003) {
      return 'provider-misconfigured';
    }
    if (status === 429 || code === 20429 || code === 60203) {
      return 'throttled';
    }
    if (status >= 500) {
      return 'unavailable';
    }
    if (code === 60200 || code === 21211) {
      return 'invalid-number';
    }
    return 'unknown';
  }
}
