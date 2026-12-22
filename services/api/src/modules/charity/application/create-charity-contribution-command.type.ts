import type { Language } from '@common/i18n/language.type';
import type { CharityContribution } from '../domain/charity-contribution.type';

/** A customer buying shares (POST /v1/customer/charity/contributions). */
export type CreateCharityContributionCommand = Readonly<{
  userId: string;
  idempotencyKey: string;
  sacrificeId: string;
  shares: number;
  intention: CharityContribution['intention'];
  onBehalfOf: string | null;
  paymentMethod: string;
  channel?: 'app' | 'web';
  locale?: Language;
}>;
