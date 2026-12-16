import { Injectable } from '@nestjs/common';
import { SmsService } from '@integrations/sms';
import type { OtpSender, OtpSent } from '../domain/ports/otp-sender.port';

/** Sends verification messages through the sms integration (ordered provider fallback). */
@Injectable()
export class SmsOtpSender implements OtpSender {
  constructor(private readonly sms: SmsService) {}

  async send(phone: string, text: string): Promise<OtpSent> {
    const sent = await this.sms.send({ to: phone, text });
    return { provider: sent.provider };
  }
}
