import type { Language } from '@common/i18n/language.type';

/** Injection token of the external OTP verifier (used when AUTH_OTP_DELIVERY=twilio_verify). */
export const OTP_VERIFIER = Symbol('OTP_VERIFIER');

/** Outcome of checking a code with the external OTP verifier. */
export type OtpVerifyResult = 'approved' | 'denied' | 'expired';

/** Delivers and checks customer OTPs through an external verification service. */
export interface OtpVerifier {
  /** Starts a verification and sends the code to `phone` in `language`. */
  start(phone: string, language: Language): Promise<void>;
  /** Checks a user-submitted code for `phone`. */
  check(phone: string, code: string): Promise<OtpVerifyResult>;
}
