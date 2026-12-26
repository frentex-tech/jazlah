import { Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import { toPage } from '@common/pagination/to-page';
import { escapeLikePattern } from '@common/text/escape-like-pattern';
import { DbContext } from '@infra/database/db-context';
import { keysetAfter } from '@infra/database/keyset-after';
import { KEYSET_ORDER } from '@infra/database/keyset-order.constants';
import { mapPrismaError } from '@infra/database/map-prisma-error';
import { TransactionRunner } from '@infra/database/transaction-runner';
import type { CustomerAccount } from './customer-account.type';
import type { CustomerAccountFilter } from './customer-account-filter.type';
import type { CustomerFeedBan } from './customer-feed-ban.type';
import type { CustomerFeedBanChange } from './customer-feed-ban-change.type';
import type { KitchenAccess } from './kitchen-access.type';
import type { StaffAccess } from './staff-access.type';
import type { StaffAccount } from './staff-account.type';
import type { StaffAudience } from '@common/auth/staff-audience.type';
import type { User } from './user.type';

/** The columns of a user row the service reads, whatever the query. */
type UserRow = Readonly<{
  id: string;
  phone: string | null;
  disabledAt: Date | null;
}>;

/**
 * The users (table `users`) and the staff access granted to them (table
 * `user_access`): the identity of every user, in every audience. A user is a phone
 * number; anyone may be a customer, while vendor, kitchen and admin access is granted,
 * one per user per audience, and can be deactivated. Signing in, sessions and tokens
 * belong to the auth module, and a customer's profile and addresses to the customers
 * module; both reach users only through this service.
 *
 * A deleted account is a tombstone: its row stays, with no phone and `deleted_at` set
 * (check constraint `users_deleted_check`), so the rows that name it keep a valid id
 * while the phone is free for a new user. Every read here leaves tombstones out: to the
 * rest of the API a deleted user does not exist.
 *
 * Phone numbers are E.164 here: callers normalise them first
 * (normalizeSaudiMobileNumber).
 */
@Injectable()
export class UsersService {
  constructor(
    private readonly db: DbContext,
    private readonly transactions: TransactionRunner,
  ) {}

  /**
   * The user with this phone, created if there is none. Safe when two requests create
   * the same user at once, and inside a transaction: the insert ignores a conflict
   * instead of failing (a failed query would end the transaction). The phone of a
   * deleted account is free, so it gets a new user.
   */
  async findOrCreateByPhone(phone: string): Promise<User> {
    try {
      await this.db.client.user.createMany({
        data: [{ phone }],
        skipDuplicates: true,
      });
      const row = await this.db.client.user.findUnique({ where: { phone } });
      if (row === null) {
        throw new Error('The user disappeared right after it was created');
      }
      return this.toUser(row);
    } catch (error) {
      mapPrismaError(error);
    }
  }

  /** The user with this id; null when there is none or the account was deleted. */
  async findById(id: string): Promise<User | null> {
    try {
      const row = await this.db.client.user.findFirst({
        where: { id, deletedAt: null },
      });
      return row === null ? null : this.toUser(row);
    } catch (error) {
      mapPrismaError(error);
    }
  }

  /** The user with this phone; null when there is none (a deleted account has no phone). */
  async findByPhone(phone: string): Promise<User | null> {
    try {
      const row = await this.db.client.user.findUnique({ where: { phone } });
      return row === null ? null : this.toUser(row);
    } catch (error) {
      mapPrismaError(error);
    }
  }

  /**
   * Locks the user's row for the rest of the transaction (`SELECT … FOR UPDATE`) and
   * returns the user; null when there is none or the account was deleted, and then
   * nothing is locked. The root lock of everything a user owns beyond their identity:
   * every write to a customer's profile, addresses or consent takes it first, and so does
   * deleting the account, so those writes and the deletion happen one after the other
   * (`modules.md`, "A write to an aggregate locks its root row first"). Call it inside a
   * transaction: outside one the lock ends with the statement.
   */
  async lockForWrite(id: string): Promise<User | null> {
    try {
      const rows = await this.db.client.$queryRaw<UserRow[]>`
        SELECT "id", "phone", "disabled_at" AS "disabledAt" FROM "users"
        WHERE "id" = ${id}::uuid AND "deleted_at" IS NULL
        FOR UPDATE`;
      const row = rows[0];
      return row === undefined ? null : this.toUser(row);
    } catch (error) {
      mapPrismaError(error);
    }
  }

  /**
   * Like lockForWrite, with a shared lock (`FOR SHARE`): many such holders at once, but
   * none while the account is being deleted. For writes that only need the user to keep
   * existing until they commit (a sign-in creating a session, an application naming its
   * applicant): if a deletion commits first, this answers null instead of letting the
   * write name a tombstone.
   */
  async lockForShare(id: string): Promise<User | null> {
    try {
      const rows = await this.db.client.$queryRaw<UserRow[]>`
        SELECT "id", "phone", "disabled_at" AS "disabledAt" FROM "users"
        WHERE "id" = ${id}::uuid AND "deleted_at" IS NULL
        FOR SHARE`;
      const row = rows[0];
      return row === undefined ? null : this.toUser(row);
    } catch (error) {
      mapPrismaError(error);
    }
  }

  /**
   * The user's access for a staff audience, or null when none is active. A kitchen
   * access's organisation is its kitchen (`kitchen_id`: `organisation_id` keeps its
   * vendors foreign key, DECISIONS.md KIT-API-1), so the principal, its sessions and the
   * realtime room `kitchen:{id}` name the kitchen.
   */
  async findActiveAccess(
    userId: string,
    audience: StaffAudience,
  ): Promise<StaffAccess | null> {
    try {
      const row = await this.db.client.userAccess.findFirst({
        where: { userId, audience, deactivatedAt: null },
      });
      return row === null
        ? null
        : {
            userId,
            audience,
            organisationId:
              audience === 'kitchen' ? row.kitchenId : row.organisationId,
          };
    } catch (error) {
      mapPrismaError(error);
    }
  }

  /** Whether the user is admin staff, active or deactivated: such a phone never orders. */
  async hasAdminAccess(userId: string): Promise<boolean> {
    try {
      return (
        (await this.db.client.userAccess.count({
          where: { userId, audience: 'admin' },
        })) > 0
      );
    } catch (error) {
      mapPrismaError(error);
    }
  }

  /** Whether the user holds any active staff access: vendor, kitchen or admin. */
  async hasActiveStaffAccess(userId: string): Promise<boolean> {
    try {
      return (
        (await this.db.client.userAccess.count({
          where: { userId, deactivatedAt: null },
        })) > 0
      );
    } catch (error) {
      mapPrismaError(error);
    }
  }

  /**
   * Customers who signed up in [from, to): users created then, not deleted, never
   * granted staff access (ADM-API-2 KPIs).
   * ASSUMPTION: a customer is a user with no `user_access` row, so a vendor or admin who
   * also orders is not counted; the auth module owns which audiences a user signed in to.
   */
  async countCustomersCreated(from: Date, to: Date): Promise<number> {
    try {
      return await this.db.client.user.count({
        where: {
          createdAt: { gte: from, lt: to },
          deletedAt: null,
          access: { none: {} },
        },
      });
    } catch (error) {
      mapPrismaError(error);
    }
  }

  /**
   * One page of customers (users not deleted and never granted staff access, as
   * countCustomersCreated), newest first (ADM-API-2). Served by `users_created_at_id_idx`;
   * a search scans: the customer list is small next to orders.
   */
  async listCustomers(
    filter: CustomerAccountFilter,
    page: PageRequest,
  ): Promise<Page<CustomerAccount>> {
    const { search } = filter;
    try {
      const rows = await this.db.client.user.findMany({
        where: {
          deletedAt: null,
          access: { none: {} },
          ...(filter.blocked === undefined
            ? {}
            : { disabledAt: filter.blocked ? { not: null } : null }),
          // Under AND, so it never meets the OR of keysetAfter.
          ...(search === undefined
            ? {}
            : {
                AND: {
                  OR: [
                    ...search.phoneParts.map((part) => ({
                      phone: { contains: escapeLikePattern(part) },
                    })),
                    { id: { in: [...search.ids] } },
                  ],
                },
              }),
          ...keysetAfter(page.cursor),
        },
        orderBy: [...KEYSET_ORDER],
        take: page.limit + 1,
      });
      return toPage(
        rows.map((row) => this.toCustomerAccount(row)),
        page.limit,
      );
    } catch (error) {
      mapPrismaError(error);
    }
  }

  /**
   * Those of `ids` who are customers (as listCustomers) and neither blocked nor one of
   * `excludedPhones` (the App Review accounts): the marketing campaigns' reach (NOT-API-1).
   */
  async reachableCustomerIds(
    ids: readonly string[],
    excludedPhones: readonly string[],
  ): Promise<string[]> {
    if (ids.length === 0) return [];
    try {
      const rows = await this.db.client.user.findMany({
        where: {
          id: { in: [...ids] },
          deletedAt: null,
          disabledAt: null,
          access: { none: {} },
          phone: { notIn: [...excludedPhones] },
        },
        select: { id: true },
      });
      return rows.map((row) => row.id);
    } catch (error) {
      mapPrismaError(error);
    }
  }

  /** The customer with this id; null when there is none, it was deleted or it is staff. */
  async findCustomer(id: string): Promise<CustomerAccount | null> {
    try {
      const row = await this.db.client.user.findFirst({
        where: { id, deletedAt: null, access: { none: {} } },
      });
      return row === null ? null : this.toCustomerAccount(row);
    } catch (error) {
      mapPrismaError(error);
    }
  }

  /**
   * Blocks the user (`disabled`: when and why) or unblocks them (null), and returns the
   * customer after it; null when there is no such customer. Signing in, refreshing and
   * ordering refuse a blocked user with ACCOUNT_DISABLED. Database only, inside the
   * caller's transaction, after lockForWrite.
   */
  async setCustomerDisabled(
    id: string,
    disabled: Readonly<{ at: Date; reason: string }> | null,
  ): Promise<CustomerAccount | null> {
    try {
      const { count } = await this.db.client.user.updateMany({
        where: { id, deletedAt: null, access: { none: {} } },
        data: {
          disabledAt: disabled?.at ?? null,
          disabledReason: disabled?.reason ?? null,
        },
      });
      return count === 1 ? this.findCustomer(id) : null;
    } catch (error) {
      mapPrismaError(error);
    }
  }

  /**
   * Makes the account a tombstone: removes the phone, which frees it for a new user, and
   * records when. False when the user does not exist or was already deleted. Database
   * only, inside the caller's transaction, after lockForWrite: the other personal data
   * (sessions, profile, addresses, applications) is removed by the account deletion,
   * which owns that order.
   */
  async markDeleted(id: string, at: Date): Promise<boolean> {
    try {
      const { count } = await this.db.client.user.updateMany({
        where: { id, deletedAt: null },
        data: { phone: null, deletedAt: at },
      });
      return count === 1;
    } catch (error) {
      mapPrismaError(error);
    }
  }

  /** Those of `ids` who are approved feed sellers (`is_feed_seller`), deleted accounts left out (feed.md §2.1). */
  async feedSellersAmong(ids: readonly string[]): Promise<string[]> {
    if (ids.length === 0) return [];
    try {
      const rows = await this.db.client.user.findMany({
        where: { id: { in: [...ids] }, deletedAt: null, isFeedSeller: true },
        select: { id: true },
      });
      return rows.map((row) => row.id);
    } catch (error) {
      mapPrismaError(error);
    }
  }

  /**
   * Makes the user an approved feed seller (an admin approved their application, #150);
   * false when there is no such live user. A repeat changes nothing. Database only,
   * inside the caller's transaction.
   */
  async markFeedSeller(id: string): Promise<boolean> {
    try {
      const { count } = await this.db.client.user.updateMany({
        where: { id, deletedAt: null },
        data: { isFeedSeller: true },
      });
      return count === 1;
    } catch (error) {
      mapPrismaError(error);
    }
  }

  /** Whether this phone is a customer's: a user with no access (as `findCustomer`). */
  async isCustomerPhone(phone: string): Promise<boolean> {
    try {
      return (
        (await this.db.client.user.count({
          where: { phone, deletedAt: null, access: { none: {} } },
        })) > 0
      );
    } catch (error) {
      mapPrismaError(error);
    }
  }

  /**
   * Grants admin access to a phone, creating the user if needed, and reactivating an
   * access that was deactivated. Doing it again changes nothing.
   */
  async grantAdminAccess(phone: string): Promise<User> {
    return this.transactions.run(async () => {
      const user = await this.findOrCreateByPhone(phone);
      try {
        await this.db.client.userAccess.createMany({
          data: [{ userId: user.id, audience: 'admin' }],
          skipDuplicates: true,
        });
        await this.db.client.userAccess.updateMany({
          where: {
            userId: user.id,
            audience: 'admin',
            deactivatedAt: { not: null },
          },
          data: { deactivatedAt: null },
        });
      } catch (error) {
        mapPrismaError(error);
      }
      return user;
    });
  }

  /**
   * Turns the user's admin access off (signing in and refreshing refuse it) or back on.
   * Database only, inside the caller's transaction; a user without admin access is left
   * as is.
   */
  async setAdminAccessActive(
    userId: string,
    active: boolean,
    at: Date,
  ): Promise<void> {
    try {
      await this.db.client.userAccess.updateMany({
        where: { userId, audience: 'admin' },
        data: { deactivatedAt: active ? null : at },
      });
    } catch (error) {
      mapPrismaError(error);
    }
  }

  /** Records a sign-in to a staff audience, for the staff pages' "last sign-in". */
  async recordSignIn(
    userId: string,
    audience: StaffAudience,
    at: Date,
  ): Promise<void> {
    try {
      await this.db.client.userAccess.updateMany({
        where: { userId, audience },
        data: { lastSignInAt: at },
      });
    } catch (error) {
      mapPrismaError(error);
    }
  }

  /** The phone and last admin sign-in of each of these users (deleted ones: no phone). */
  async staffAccountsOf(
    ids: readonly string[],
  ): Promise<ReadonlyMap<string, StaffAccount>> {
    try {
      const rows = await this.db.client.user.findMany({
        where: { id: { in: [...ids] } },
        select: {
          id: true,
          phone: true,
          access: {
            where: { audience: 'admin' },
            select: { lastSignInAt: true },
          },
        },
      });
      return new Map(
        rows.map((row) => [
          row.id,
          {
            phone: row.phone,
            lastSignInAt: row.access[0]?.lastSignInAt ?? null,
          },
        ]),
      );
    } catch (error) {
      mapPrismaError(error);
    }
  }

  /**
   * Grants vendor access for `vendorId` to an existing user: creates the access, or
   * reactivates a deactivated one and points it at this vendor. Granting it again
   * changes nothing. A user works for one vendor: an active access for another vendor is
   * refused with VENDOR_ACCESS_ALREADY_HELD, and nothing changes.
   *
   * Database only, so it runs inside the caller's transaction (the approval of a vendor
   * application); the decision is one conditional update, safe beside a concurrent call.
   */
  async grantVendorAccess(userId: string, vendorId: string): Promise<void> {
    try {
      await this.db.client.userAccess.createMany({
        data: [{ userId, audience: 'vendor', organisationId: vendorId }],
        skipDuplicates: true,
      });
      const { count } = await this.db.client.userAccess.updateMany({
        where: {
          userId,
          audience: 'vendor',
          OR: [{ organisationId: vendorId }, { deactivatedAt: { not: null } }],
        },
        data: { organisationId: vendorId, deactivatedAt: null },
      });
      if (count === 0) {
        throw new AppError(ErrorCode.VENDOR_ACCESS_ALREADY_HELD);
      }
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      mapPrismaError(error);
    }
  }

  /**
   * Grants kitchen access for `kitchenId` to an existing user, named `name` (KIT-API-1):
   * creates the access, or reactivates a deactivated one (also one deactivated before
   * kitchens existed) and points it at this kitchen. A user works for one kitchen: an
   * active access here is STAFF_ALREADY_EXISTS, one for another kitchen
   * KITCHEN_ACCESS_ALREADY_HELD, and nothing changes. Database only, inside the caller's
   * transaction; each step is one conditional write.
   */
  async grantKitchenAccess(
    userId: string,
    kitchenId: string,
    name: string,
  ): Promise<void> {
    try {
      const created = await this.db.client.userAccess.createMany({
        data: [{ userId, audience: 'kitchen', kitchenId, name }],
        skipDuplicates: true,
      });
      if (created.count === 1) return;
      const reactivated = await this.db.client.userAccess.updateMany({
        where: { userId, audience: 'kitchen', deactivatedAt: { not: null } },
        data: { kitchenId, name, deactivatedAt: null },
      });
      if (reactivated.count === 1) return;
      const active = await this.db.client.userAccess.findFirst({
        where: { userId, audience: 'kitchen', deactivatedAt: null },
      });
      throw new AppError(
        active?.kitchenId === kitchenId
          ? ErrorCode.STAFF_ALREADY_EXISTS
          : ErrorCode.KITCHEN_ACCESS_ALREADY_HELD,
      );
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      mapPrismaError(error);
    }
  }

  /**
   * Turns the user's access to this kitchen off (signing in and refreshing refuse it) or
   * back on; false when the user has no access to this kitchen. Database only, inside
   * the caller's transaction.
   */
  async setKitchenAccessActive(
    userId: string,
    kitchenId: string,
    active: boolean,
    at: Date,
  ): Promise<boolean> {
    try {
      const { count } = await this.db.client.userAccess.updateMany({
        where: { userId, audience: 'kitchen', kitchenId },
        data: { deactivatedAt: active ? null : at },
      });
      return count === 1;
    } catch (error) {
      mapPrismaError(error);
    }
  }

  /**
   * The users of these kitchens, active or not, earliest invited first (deleted
   * accounts left out).
   */
  async kitchenAccessesOf(
    kitchenIds: readonly string[],
  ): Promise<KitchenAccess[]> {
    if (kitchenIds.length === 0) return [];
    try {
      const rows = await this.db.client.userAccess.findMany({
        where: {
          audience: 'kitchen',
          kitchenId: { in: [...kitchenIds] },
          user: { deletedAt: null },
        },
        include: { user: { select: { phone: true } } },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      });
      return rows.flatMap((row) =>
        row.kitchenId === null || row.user.phone === null
          ? []
          : [
              {
                userId: row.userId,
                kitchenId: row.kitchenId,
                name: row.name ?? '',
                phone: row.user.phone,
                isActive: row.deactivatedAt === null,
                lastSignInAt: row.lastSignInAt,
                // shortcut: a re-invited access keeps the time it was first granted; add an
                // invited_at column if supervisors must follow the latest invitation.
                invitedAt: row.createdAt,
              },
            ],
      );
    } catch (error) {
      mapPrismaError(error);
    }
  }

  /** The names these users were invited to a kitchen with, by user id; a user without one is left out. */
  async kitchenUserNamesOf(
    userIds: readonly string[],
  ): Promise<ReadonlyMap<string, string>> {
    if (userIds.length === 0) return new Map();
    try {
      const rows = await this.db.client.userAccess.findMany({
        where: { audience: 'kitchen', userId: { in: [...userIds] } },
        select: { userId: true, name: true },
      });
      return new Map(
        rows.flatMap((row) =>
          row.name === null || row.name.trim() === ''
            ? []
            : [[row.userId, row.name] as const],
        ),
      );
    } catch (error) {
      mapPrismaError(error);
    }
  }

  /**
   * The feed ban state of those of `ids` who are customers (as findCustomer), by id; a
   * staff member, a deleted account or an unknown id is left out (moderation.md §5.5).
   */
  async feedBansOf(
    ids: readonly string[],
  ): Promise<ReadonlyMap<string, CustomerFeedBan>> {
    if (ids.length === 0) return new Map();
    try {
      const rows = await this.db.client.user.findMany({
        where: { id: { in: [...ids] }, deletedAt: null, access: { none: {} } },
      });
      return new Map(rows.map((row) => [row.id, this.toCustomerFeedBan(row)]));
    } catch (error) {
      mapPrismaError(error);
    }
  }

  /**
   * Sets the customer's feed ban (`ban`) on one who isn't banned, or clears every ban
   * column (null) of one who is: a conditional update, so the state after it, or null when
   * it did not apply (no such customer, or already in that state). Database only, inside the
   * caller's transaction, after lockForWrite (check `users_feed_ban_check`).
   */
  async setFeedBan(
    id: string,
    ban: CustomerFeedBanChange | null,
  ): Promise<CustomerFeedBan | null> {
    try {
      const { count } = await this.db.client.user.updateMany({
        where: {
          id,
          deletedAt: null,
          access: { none: {} },
          feedBanned: ban === null,
        },
        data: {
          feedBanned: ban !== null,
          feedBannedAt: ban?.at ?? null,
          feedBanReason: ban?.reason ?? null,
          feedBannedBy: ban?.byId ?? null,
          feedBanReportId: ban?.reportId ?? null,
        },
      });
      return count === 1
        ? ((await this.feedBansOf([id])).get(id) ?? null)
        : null;
    } catch (error) {
      mapPrismaError(error);
    }
  }

  /**
   * One page of feed-banned customers, newest ban first: the cursor's `createdAt` is the
   * last item's `feedBannedAt` (index `users_feed_banned_at_idx`). `search` as
   * listCustomers'.
   */
  async listFeedBanned(
    search: CustomerAccountFilter['search'],
    page: PageRequest,
  ): Promise<Page<CustomerFeedBan>> {
    const { cursor } = page;
    try {
      const rows = await this.db.client.user.findMany({
        where: {
          AND: [
            { feedBanned: true, deletedAt: null, access: { none: {} } },
            ...(search === undefined
              ? []
              : [
                  {
                    OR: [
                      ...search.phoneParts.map((part) => ({
                        phone: { contains: escapeLikePattern(part) },
                      })),
                      { id: { in: [...search.ids] } },
                    ],
                  },
                ]),
            ...(cursor === null
              ? []
              : [
                  {
                    feedBannedAt: { lte: cursor.createdAt },
                    OR: [
                      { feedBannedAt: { lt: cursor.createdAt } },
                      { feedBannedAt: cursor.createdAt, id: { lt: cursor.id } },
                    ],
                  },
                ]),
          ],
        },
        orderBy: [{ feedBannedAt: 'desc' }, { id: 'desc' }],
        take: page.limit + 1,
      });
      const items = rows
        .slice(0, page.limit)
        .map((row) => this.toCustomerFeedBan(row));
      const last = items.at(-1);
      return {
        items,
        nextCursor:
          rows.length > page.limit && last?.feedBannedAt != null
            ? { createdAt: last.feedBannedAt, id: last.id }
            : null,
      };
    } catch (error) {
      mapPrismaError(error);
    }
  }

  private toCustomerFeedBan(
    row: UserRow &
      Readonly<{
        isFeedSeller: boolean;
        feedBanned: boolean;
        feedBannedAt: Date | null;
        feedBanReason: string | null;
        feedBannedBy: string | null;
        feedBanReportId: string | null;
      }>,
  ): CustomerFeedBan {
    return {
      id: row.id,
      phone: this.toUser(row).phone,
      isFeedSeller: row.isFeedSeller,
      feedBanned: row.feedBanned,
      feedBannedAt: row.feedBannedAt,
      feedBanReason: row.feedBanReason,
      feedBannedBy: row.feedBannedBy,
      feedBanReportId: row.feedBanReportId,
    };
  }

  private toCustomerAccount(
    row: UserRow & Readonly<{ createdAt: Date; disabledReason: string | null }>,
  ): CustomerAccount {
    const { phone } = this.toUser(row);
    return {
      id: row.id,
      phone,
      createdAt: row.createdAt,
      disabledAt: row.disabledAt,
      disabledReason: row.disabledReason,
    };
  }

  private toUser(row: UserRow): User {
    if (row.phone === null) {
      // users_deleted_check: only a deleted account has no phone, and every read here
      // leaves deleted accounts out.
      throw new Error(`User ${row.id} has no phone but is not deleted`);
    }
    return { id: row.id, phone: row.phone, disabledAt: row.disabledAt };
  }
}
