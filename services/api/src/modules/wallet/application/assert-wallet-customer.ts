import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { WalletCustomers } from '../domain/ports/wallet-customers.port';

/** NOT_FOUND unless the account exists and is not deleted. */
export async function assertWalletCustomer(
  customers: WalletCustomers,
  userId: string,
): Promise<void> {
  if (!(await customers.exists(userId))) {
    throw new AppError(ErrorCode.NOT_FOUND);
  }
}
