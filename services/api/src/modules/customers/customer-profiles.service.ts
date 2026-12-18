import { Inject, Injectable } from '@nestjs/common';
import { DbContext } from '@infra/database/db-context';
import type { CustomerProfile as CustomerProfileRow } from '@infra/database/generated/prisma/client';
import { escapeLikePattern } from '@common/text/escape-like-pattern';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import { TransactionRunner } from '@infra/database/transaction-runner';
import { UsersService } from '@modules/users';
import type { CustomerAccounts } from './customer-accounts.type';
import type { CustomerProfile } from './customer-profile.type';
import type { CustomerProfileChanges } from './customer-profile-changes.type';
import { lockCustomer } from './lock-customer';

/** The profile of a customer who never saved one. */
const NO_PROFILE: CustomerProfile = {
  fullName: null,
  email: null,
  preferredLanguage: 'ar',
  isComplete: false,
};

/**
 * Customers' profiles (table `customer_profiles`, FR-ACC-02): a full name, an optional
 * email (stored lowercase, not verified, possibly shared by two accounts) and the
 * preferred language. One row per customer, created at the first save; a customer
 * without one has the defaults (NO_PROFILE). Complete once it has a full name.
 *
 * Writes lock the user's row first (lockCustomer), like every write to what a customer
 * keeps, so a save never lands on a deleted account.
 */
@Injectable()
export class CustomerProfilesService {
  constructor(
    private readonly db: DbContext,
    @Inject(UsersService) private readonly accounts: CustomerAccounts,
    // Narrowed to what is used, so a unit test passes a plain object.
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
  ) {}

  /**
   * The customer's profile, or the defaults when none was saved. A read only: the
   * caller has checked the user (the auth module's `me` and sign-in).
   */
  async profileOf(userId: string): Promise<CustomerProfile> {
    try {
      const row = await this.db.client.customerProfile.findUnique({
        where: { userId },
      });
      return row === null ? NO_PROFILE : this.toProfile(row);
    } catch (error) {
      mapPrismaError(error);
    }
  }

  /** The saved profiles of these customers, by user id; a customer without one is left out. */
  async profilesOf(
    userIds: readonly string[],
  ): Promise<ReadonlyMap<string, CustomerProfile>> {
    try {
      const rows = await this.db.client.customerProfile.findMany({
        where: { userId: { in: [...userIds] } },
      });
      return new Map(rows.map((row) => [row.userId, this.toProfile(row)]));
    } catch (error) {
      mapPrismaError(error);
    }
  }

  /**
   * The customers whose full name contains `text`, case-insensitively and literally (the
   * admin customers search, ADM-API-2).
   * shortcut: answers every match, which the caller passes on as an id list; bound it or
   * join the users list if names ever match tens of thousands of customers.
   */
  async userIdsNamed(text: string): Promise<string[]> {
    try {
      const rows = await this.db.client.customerProfile.findMany({
        where: {
          fullName: { contains: escapeLikePattern(text), mode: 'insensitive' },
        },
        select: { userId: true },
      });
      return rows.map((row) => row.userId);
    } catch (error) {
      mapPrismaError(error);
    }
  }

  /**
   * Locks the customer's user row for the rest of the caller's transaction and returns
   * their mobile: the first step of placing an order, taken before any other lock
   * (account deletion locks the user first, then deletes the cart under it). UNAUTHORIZED
   * for a deleted account, ACCOUNT_DISABLED for a disabled one, whatever the fulfilment.
   * Call inside `TransactionRunner.run`.
   */
  async lockAccount(userId: string): Promise<Readonly<{ phone: string }>> {
    const user = await lockCustomer(this.accounts, userId);
    return { phone: user.phone };
  }

  /**
   * Saves changes to the customer's profile, creating it at the first save, and returns
   * it. UNAUTHORIZED for a deleted account, ACCOUNT_DISABLED for a disabled one.
   */
  update(
    userId: string,
    changes: CustomerProfileChanges,
  ): Promise<CustomerProfile> {
    return this.transactions.run(async () => {
      await lockCustomer(this.accounts, userId);
      try {
        return this.toProfile(
          await this.db.client.customerProfile.upsert({
            where: { userId },
            create: { userId, ...changes },
            update: changes,
          }),
        );
      } catch (error) {
        mapPrismaError(error);
      }
    });
  }

  /**
   * Deletes the customer's profile (an account deletion). Database only, inside the
   * caller's transaction, after the user's row is locked.
   */
  async eraseOf(userId: string): Promise<void> {
    try {
      await this.db.client.customerProfile.deleteMany({ where: { userId } });
    } catch (error) {
      mapPrismaError(error);
    }
  }

  private toProfile(row: CustomerProfileRow): CustomerProfile {
    return {
      fullName: row.fullName,
      email: row.email,
      preferredLanguage: row.preferredLanguage,
      isComplete: row.fullName !== null,
    };
  }
}
