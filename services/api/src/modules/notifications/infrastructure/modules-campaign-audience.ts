import { Inject, Injectable } from '@nestjs/common';
import { authConfig } from '@config/auth.config';
import type { AuthConfig } from '@config/auth-config.type';
import { DbContext } from '@infra/database/db-context';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import {
  CustomerAddressesService,
  MarketingConsentsService,
} from '@modules/customers';
import { GetLoyaltyTierMembersUseCase } from '@modules/loyalty';
import { GetCustomerOrderSummariesUseCase } from '@modules/orders';
import { UsersService } from '@modules/users';
import type { CampaignAudience } from '../domain/ports/campaign-audience.port';
import type { CampaignScreen } from '../domain/campaign-screen.type';
import type { CampaignSegment } from '../domain/campaign-segment.type';

/**
 * `CampaignAudience` through the customers, users, orders and loyalty exports; devices are
 * this module's own table. The App Review accounts come from `AUTH_REVIEW_ACCOUNTS`.
 * shortcut: every set is held in memory (ids only, a few MB at 100k customers); move to
 * a database-side join if the customer base grows past that.
 */
@Injectable()
export class ModulesCampaignAudience implements CampaignAudience {
  constructor(
    private readonly db: DbContext,
    private readonly consents: MarketingConsentsService,
    private readonly addresses: CustomerAddressesService,
    private readonly users: UsersService,
    private readonly orders: GetCustomerOrderSummariesUseCase,
    private readonly tiers: GetLoyaltyTierMembersUseCase,
    @Inject(authConfig.KEY)
    private readonly auth: Pick<AuthConfig, 'reviewAccounts'>,
  ) {}

  async reachable(): Promise<readonly string[]> {
    return this.users.reachableCustomerIds(
      await this.consents.grantedUserIds(),
      this.auth.reviewAccounts.map((account) => account.phone),
    );
  }

  async screen(userIds: readonly string[]): Promise<CampaignScreen> {
    if (userIds.length === 0) return { reachable: [], consenting: [] };
    return {
      reachable: await this.users.reachableCustomerIds(
        userIds,
        this.auth.reviewAccounts.map((account) => account.phone),
      ),
      consenting: await this.consents.grantedUserIds(userIds),
    };
  }

  async withDevices(userIds: readonly string[]): Promise<readonly string[]> {
    if (userIds.length === 0) return [];
    const rows = await this.db.client.device
      .findMany({
        where: { userId: { in: [...userIds] } },
        distinct: ['userId'],
        select: { userId: true },
      })
      .catch(mapPrismaError);
    return rows.map((row) => row.userId);
  }

  inCity(userIds: readonly string[], city: string): Promise<readonly string[]> {
    return this.addresses.userIdsInCity(userIds, city);
  }

  async ordered(
    userIds: readonly string[],
    since: Date | null,
  ): Promise<readonly string[]> {
    const summaries = await this.orders.execute(userIds);
    return userIds.filter((userId) => {
      const last = summaries.get(userId)?.lastOrderAt ?? null;
      return last !== null && (since === null || last >= since);
    });
  }

  inTier(
    userIds: readonly string[],
    tier: Extract<CampaignSegment, { kind: 'loyalty_tier' }>['tier'],
  ): Promise<readonly string[]> {
    return this.tiers.execute(userIds, tier);
  }
}
