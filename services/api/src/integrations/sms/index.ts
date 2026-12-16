export { SmsModule } from './sms.module';
export { SmsService } from './sms.service';
export { SMS_PORTS, type SmsPort } from './sms.port';
export {
  OTP_VERIFY_PORT,
  type OtpVerifyCheckOutcome,
  type OtpVerifyCheckRequest,
  type OtpVerifyPort,
  type OtpVerifyStartRequest,
} from './otp-verify.port';
export { SmsConfigurationError, SmsError, SmsNotSentError } from './sms.errors';
export type {
  SendSmsRequest,
  SmsFailureReason,
  SmsMessage,
  SmsProviderFailure,
  SmsSent,
} from './sms.types';
