import type { Language } from '@common/i18n/language.type';
import type { OtpVerifier, OtpVerifyResult } from '../ports/otp-verifier.port';

export class InMemoryOtpVerifier implements OtpVerifier {
  readonly started: Array<{ phone: string; language: Language }> = [];
  readonly checked: Array<{ phone: string; code: string }> = [];
  startError?: Error;
  checkError?: Error;
  checkResult: OtpVerifyResult = 'approved';

  start(phone: string, language: Language): Promise<void> {
    this.started.push({ phone, language });
    if (this.startError !== undefined) {
      return Promise.reject(this.startError);
    }
    return Promise.resolve();
  }

  check(phone: string, code: string): Promise<OtpVerifyResult> {
    this.checked.push({ phone, code });
    if (this.checkError !== undefined) {
      return Promise.reject(this.checkError);
    }
    return Promise.resolve(this.checkResult);
  }
}
