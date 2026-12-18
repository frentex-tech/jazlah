export { MailModule } from './mail.module';
export { MailService } from './mail.service';
export { MAIL_PORTS, type MailPort } from './mail.port';
export {
  MailConfigurationError,
  MailError,
  MailNotSentError,
} from './mail.errors';
export type {
  MailFailureReason,
  MailMessage,
  MailProviderFailure,
  MailSent,
} from './mail.types';
