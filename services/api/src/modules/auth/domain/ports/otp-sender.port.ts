/** Injection token of the OtpSender. */
export const OTP_SENDER = Symbol('OTP_SENDER');

/** Which SMS provider handled the verification message. */
export type OtpSent = Readonly<{
  provider: string;
}>;

/** Delivers a verification message to a phone. */
export interface OtpSender {
  /** Rejects when the message could not be sent. */
  send(phone: string, text: string): Promise<OtpSent>;
}
