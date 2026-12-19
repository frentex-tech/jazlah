import type { CampaignAudience } from '../ports/campaign-audience.port';

type Customer = Readonly<{
  id: string;
  reachable: boolean;
  device: boolean;
  city?: string;
  lastOrderAt?: Date;
  tier?: 'silver' | 'gold' | 'platinum';
}>;

/** Customers described by hand; `reachable` stands for consent, active and not an App Review account. */
export class InMemoryCampaignAudience implements CampaignAudience {
  constructor(private readonly customers: readonly Customer[]) {}

  reachable(): Promise<readonly string[]> {
    return Promise.resolve(
      this.customers.filter((row) => row.reachable).map((row) => row.id),
    );
  }

  withDevices(userIds: readonly string[]): Promise<readonly string[]> {
    return this.keep(userIds, (row) => row.device);
  }

  inCity(userIds: readonly string[], city: string): Promise<readonly string[]> {
    return this.keep(userIds, (row) => row.city === city);
  }

  ordered(
    userIds: readonly string[],
    since: Date | null,
  ): Promise<readonly string[]> {
    return this.keep(
      userIds,
      (row) =>
        row.lastOrderAt !== undefined &&
        (since === null || row.lastOrderAt >= since),
    );
  }

  inTier(
    userIds: readonly string[],
    tier: 'silver' | 'gold' | 'platinum',
  ): Promise<readonly string[]> {
    return this.keep(userIds, (row) => (row.tier ?? 'silver') === tier);
  }

  private keep(
    userIds: readonly string[],
    test: (row: Customer) => boolean,
  ): Promise<readonly string[]> {
    return Promise.resolve(
      userIds.filter((id) => {
        const row = this.customers.find((customer) => customer.id === id);
        return row !== undefined && test(row);
      }),
    );
  }
}
