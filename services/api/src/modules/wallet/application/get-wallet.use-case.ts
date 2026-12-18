import { Inject, Injectable } from '@nestjs/common';
import type { Money } from '@common/money/money';
import {
  WALLET_CUSTOMERS,
  type WalletCustomers,
} from '../domain/ports/wallet-customers.port';
import {
  WALLET_REPOSITORY,
  type WalletRepository,
} from '../domain/ports/wallet.repository.port';
import { assertWalletCustomer } from './assert-wallet-customer';

/** A customer's balance (GET customer/wallet, GET admin/customers/:id/wallet); NOT_FOUND for an unknown or deleted account. */
@Injectable()
export class GetWalletUseCase {
  constructor(
    @Inject(WALLET_REPOSITORY) private readonly wallets: WalletRepository,
    @Inject(WALLET_CUSTOMERS) private readonly customers: WalletCustomers,
  ) {}

  async execute(userId: string): Promise<Money> {
    await assertWalletCustomer(this.customers, userId);
    return this.wallets.balanceOf(userId);
  }
}
