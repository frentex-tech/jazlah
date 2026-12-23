import type { LocalizedText } from '@common/i18n/localized-text.type';
import type { Money } from '@common/money/money';
import type { OccasionBreakdownKind } from './occasion-breakdown-kind.type';

/** One row of a price breakdown, as the client shows it. */
export type OccasionBreakdownEntry = Readonly<{
  kind: OccasionBreakdownKind;
  label: LocalizedText;
  amount: Money;
}>;
