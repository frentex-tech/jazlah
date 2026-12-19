import { Inject, Injectable } from '@nestjs/common';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import type { WalletEntry } from '../domain/wallet-entry.type';
import {
  WALLET_CUSTOMERS,
  type WalletCustomers,
} from '../domain/ports/wallet-customers.port';
import {
  WALLET_REPOSITORY,
  type WalletRepository,
} from '../domain/ports/wallet.repository.port';
import { assertWalletCustomer } from './assert-wallet-customer';

/** One page of a customer's wallet movements, newest first; NOT_FOUND for an unknown or deleted account. */
@Injectable()
export class ListWalletTransactionsUseCase {
  constructor(
    @Inject(WALLET_REPOSITORY) private readonly wallets: WalletRepository,
    @Inject(WALLET_CUSTOMERS) private readonly customers: WalletCustomers,
  ) {}

  async execute(userId: string, page: PageRequest): Promise<Page<WalletEntry>> {
    await assertWalletCustomer(this.customers, userId);
    return this.wallets.list(userId, page);
  }
}
