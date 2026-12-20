/** A campaign's reach, per customer: snapshotted, pushed to at least one device, failed on every device (or had none left), and opened in the inbox. */
export type CampaignStats = Readonly<{
  targeted: number;
  sent: number;
  failed: number;
  readCount: number;
  /** Recipients not sent to, by reason: the one-campaign-a-day cap, or consent withdrawn after the snapshot. */
  skipped: Readonly<{
    dailyCap: number;
    noConsent: number;
    unreachable: number;
  }>;
}>;
