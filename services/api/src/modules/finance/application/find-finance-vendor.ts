import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { FinanceVendor } from '../domain/finance-vendor.type';
import type { FinanceVendors } from '../domain/ports/finance-vendors.port';

/** The store, or NOT_FOUND. */
export async function findFinanceVendor(
  vendors: FinanceVendors,
  vendorId: string,
): Promise<FinanceVendor> {
  const vendor = (await vendors.byIds([vendorId])).get(vendorId);
  if (vendor === undefined) throw new AppError(ErrorCode.NOT_FOUND);
  return vendor;
}
