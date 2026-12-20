/** Who of a batch may still get a campaign: by reach (skipped `unreachable`) and by consent (skipped `no_consent`). */
export type CampaignScreen = Readonly<{
  reachable: readonly string[];
  consenting: readonly string[];
}>;
