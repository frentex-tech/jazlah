import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { toNextCursor } from '@common/pagination/to-next-cursor';
import { toPageRequest } from '@common/pagination/to-page-request';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { AuditLogWriter } from '@infra/audit/audit-log-writer';
import { TransactionRunner } from '@infra/database/transaction-runner';
import {
  GetCustomerOrderSummariesUseCase,
  type CustomerOrderSummary,
} from '@modules/orders';
import { UsersService, type CustomerAccount } from '@modules/users';
import { GetWalletUseCase } from '@modules/wallet';
import { CustomerProfilesService } from './customer-profiles.service';
import { CUSTOMERS_AUDIT } from './customers-audit-actions.constants';
import type { AdminCustomerPageResponseDto } from './dto/admin-customer-page-response.dto';
import type { AdminCustomerResponseDto } from './dto/admin-customer-response.dto';
import type { ListAdminCustomersQueryDto } from './dto/list-admin-customers-query.dto';
import { MarketingConsentsService } from './marketing-consents.service';
import { phoneSearchParts } from './phone-search-parts';
import { toAdminCustomerSummary } from './to-admin-customer-response';

/**
 * Customers as admins see them (ADM-API-2, issue #112): the list, one customer, and
 * blocking. A customer is a user never granted staff access (UsersService); their name,
 * email and consent are this module's, their orders the orders module's.
 *
 * Blocking sets the user's `disabled_at` and reason: signing in, refreshing (which also
 * revokes that session) and placing orders then refuse with ACCOUNT_DISABLED; an access
 * token already issued works until it expires (AUTH_ACCESS_TOKEN_TTL_SECONDS, at most an
 * hour). Blocking a blocked customer, or unblocking an active one, changes nothing and
 * writes no audit entry.
 */
@Injectable()
export class AdminCustomersService {
  constructor(
    private readonly users: UsersService,
    private readonly profiles: CustomerProfilesService,
    private readonly consents: MarketingConsentsService,
    private readonly orders: GetCustomerOrderSummariesUseCase,
    private readonly wallets: GetWalletUseCase,
    private readonly audit: AuditLogWriter,
    private readonly transactions: TransactionRunner,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  /** One page, newest first; `q` matches part of the name or of the mobile. */
  async list(
    query: ListAdminCustomersQueryDto,
  ): Promise<AdminCustomerPageResponseDto> {
    const { q, status } = query;
    const page = await this.users.listCustomers(
      {
        blocked: status === undefined ? undefined : status === 'blocked',
        search:
          q === undefined
            ? undefined
            : {
                phoneParts: phoneSearchParts(q),
                ids: await this.profiles.userIdsNamed(q),
              },
      },
      toPageRequest(query),
    );
    const ids = page.items.map((account) => account.id);
    const [profiles, orders] = await Promise.all([
      this.profiles.profilesOf(ids),
      this.orders.execute(ids),
    ]);
    return {
      items: page.items.map((account) =>
        toAdminCustomerSummary(
          account,
          profiles.get(account.id)?.fullName ?? null,
          this.ordersOf(orders, account.id),
        ),
      ),
      nextCursor: toNextCursor(page),
    };
  }

  /** The customer; NOT_FOUND for none, a deleted account or staff. */
  async get(id: string): Promise<AdminCustomerResponseDto> {
    const account = await this.users.findCustomer(id);
    if (account === null) {
      throw new AppError(ErrorCode.NOT_FOUND);
    }
    return this.toResponse(account);
  }

  /** Blocks the customer with a reason, audited. */
  block(
    id: string,
    reason: string,
    actorId: string,
    ip?: string,
  ): Promise<AdminCustomerResponseDto> {
    return this.change(id, actorId, true, reason, ip);
  }

  /** Unblocks the customer, audited. */
  unblock(
    id: string,
    actorId: string,
    ip?: string,
  ): Promise<AdminCustomerResponseDto> {
    return this.change(id, actorId, false, null, ip);
  }

  private async change(
    id: string,
    actorId: string,
    blocked: boolean,
    reason: string | null,
    ip?: string,
  ): Promise<AdminCustomerResponseDto> {
    const account = await this.transactions.run(async () => {
      const locked = await this.users.lockForWrite(id);
      const before = locked === null ? null : await this.users.findCustomer(id);
      if (before === null) {
        throw new AppError(ErrorCode.NOT_FOUND);
      }
      if ((before.disabledAt !== null) === blocked) {
        return before;
      }
      const after = await this.users.setCustomerDisabled(
        id,
        reason === null ? null : { at: this.clock.now(), reason },
      );
      if (after === null) {
        throw new AppError(ErrorCode.NOT_FOUND);
      }
      const name = (await this.profiles.profilesOf([id])).get(id)?.fullName;
      await this.audit.write({
        actorId,
        ...(blocked ? CUSTOMERS_AUDIT.blocked : CUSTOMERS_AUDIT.unblocked),
        entityId: id,
        entityLabel: name ?? before.phone,
        metadata: reason === null ? {} : { reason },
        before: blockSnapshot(before),
        after: blockSnapshot(after),
        ip,
      });
      return after;
    });
    return this.toResponse(account);
  }

  private async toResponse(
    account: CustomerAccount,
  ): Promise<AdminCustomerResponseDto> {
    const [profile, consent, orders, balance] = await Promise.all([
      this.profiles.profileOf(account.id),
      this.consents.currentOf(account.id),
      this.orders.execute([account.id]),
      this.wallets.execute(account.id),
    ]);
    return {
      ...toAdminCustomerSummary(
        account,
        profile.fullName,
        this.ordersOf(orders, account.id),
      ),
      email: profile.email,
      walletBalanceHalalas: balance.halalas,
      marketingConsent: consent.granted,
      blockedReason: account.disabledReason,
      blockedAt: account.disabledAt,
    };
  }

  private ordersOf(
    orders: ReadonlyMap<string, CustomerOrderSummary>,
    id: string,
  ): CustomerOrderSummary {
    const summary = orders.get(id);
    if (summary === undefined) {
      // GetCustomerOrderSummariesUseCase answers every id it is given.
      throw new Error(`No order summary for customer ${id}`);
    }
    return summary;
  }
}

/** The audited fields of a block or unblock: the status, and the reason while blocked. */
function blockSnapshot(
  account: CustomerAccount,
): Record<string, string | null> {
  return {
    status: account.disabledAt === null ? 'active' : 'blocked',
    blockedReason: account.disabledReason,
  };
}
