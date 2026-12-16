import type { Language } from '@common/i18n/language.type';

/** Injection token of the external OTP verification service (e.g. Twilio Verify). */
export const OTP_VERIFY_PORT = Symbol('OTP_VERIFY_PORT');

/** Parameters to start a verification challenge via an external OTP service. */
export type OtpVerifyStartRequest = Readonly<{
  /** E.164 phone number. */
  to: string;
  /** Locale for the SMS template. */
  locale: Language;
}>;

/** Parameters to check a user-submitted verification code. */
export type OtpVerifyCheckRequest = Readonly<{
  /** E.164 phone number. */
  to: string;
  /** Code entered by the user. */
  code: string;
}>;

/**
 * Outcome of checking a verification code with the external OTP service.
 * - `approved`: code matched; proceed to sign in.
 * - `denied`: code did not match; return OTP_INVALID.
 * - `expired`: verification not found, expired, or max attempts reached; return OTP_EXPIRED.
 */
export type OtpVerifyCheckOutcome = 'approved' | 'denied' | 'expired';

/** Port for starting and checking OTP verifications through an external provider. */
export interface OtpVerifyPort {
  start(request: OtpVerifyStartRequest): Promise<void>;
  check(request: OtpVerifyCheckRequest): Promise<OtpVerifyCheckOutcome>;
}
