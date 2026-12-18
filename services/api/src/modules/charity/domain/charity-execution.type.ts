import type { LocalizedText } from '@common/i18n/localized-text.type';
import type { NewCharityProof } from './new-charity-proof.type';

/** What an admin records when a full sacrifice is slaughtered (FR-CHR-02). */
export type CharityExecution = Readonly<{
  /** `yyyy-MM-dd` in Riyadh; null when not given. */
  slaughteredAt: string | null;
  distributionArea: LocalizedText | null;
  familiesServed: number | null;
  proof: readonly NewCharityProof[];
}>;
