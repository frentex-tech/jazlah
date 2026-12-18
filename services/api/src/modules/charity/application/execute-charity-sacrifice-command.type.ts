import type { LocalizedText } from '@common/i18n/localized-text.type';

/** What an admin sends to mark a sacrifice executed. */
export type ExecuteCharitySacrificeCommand = Readonly<{
  proofMediaIds: readonly string[];
  /** `yyyy-MM-dd`; null when not given. */
  slaughteredAt: string | null;
  distributionArea: LocalizedText | null;
  familiesServed: number | null;
}>;
