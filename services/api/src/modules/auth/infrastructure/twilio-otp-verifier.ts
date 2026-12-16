import { Inject, Injectable } from '@nestjs/common';
import type { Language } from '@common/i18n/language.type';
import { OTP_VERIFY_PORT, type OtpVerifyPort } from '@integrations/sms';
import type {
  OtpVerifier,
  OtpVerifyResult,
} from '../domain/ports/otp-verifier.port';

/** Delegates customer OTP start and check to the SMS integration's verify port. */
@Injectable()
export class TwilioOtpVerifier implements OtpVerifier {
  constructor(
    @Inject(OTP_VERIFY_PORT) private readonly verify: OtpVerifyPort,
  ) {}

  async start(phone: string, language: Language): Promise<void> {
    await this.verify.start({ to: phone, locale: language });
  }

  async check(phone: string, code: string): Promise<OtpVerifyResult> {
    return this.verify.check({ to: phone, code });
  }
}
