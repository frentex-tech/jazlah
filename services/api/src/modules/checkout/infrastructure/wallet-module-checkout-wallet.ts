import { Injectable } from '@nestjs/common';
import type { Money } from '@common/money/money';
import { FeatureFlagsService } from '@modules/settings';
import { GetWalletUseCase } from '@modules/wallet';
import type { CheckoutWallet } from '../domain/ports/checkout-wallet.port';

/** `CheckoutWallet` on the wallet module's `GetWalletUseCase`, behind the `wallet` flag. */
@Injectable()
export class WalletModuleCheckoutWallet implements CheckoutWallet {
  constructor(
    private readonly wallets: GetWalletUseCase,
    private readonly features: FeatureFlagsService,
  ) {}

  async balanceOf(userId: string): Promise<Money | null> {
    if (!(await this.features.isEnabled('wallet'))) return null;
    return this.wallets.execute(userId);
  }
}
