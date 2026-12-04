export type FreshnessInput = Readonly<{
  slaughteredAt: string;
  mediaIds: readonly string[];
  vetName?: string;
  vetStampMediaId?: string;
}>;
