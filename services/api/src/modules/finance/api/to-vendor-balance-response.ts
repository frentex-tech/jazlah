import type { VendorBalanceView } from '../application/vendor-balance-view.type';
import type { VendorBalanceResponseDto } from './dto/vendor-balance-response.dto';

/** A store's balance as the API sends it. */
export function toVendorBalanceResponse(
  view: VendorBalanceView,
): VendorBalanceResponseDto {
  return {
    vendorId: view.vendorId,
    vendorName: view.vendorName,
    salesHalalas: view.sales.halalas,
    commissionHalalas: view.commission.halalas,
    balanceHalalas: view.balance.halalas,
    status: view.status,
  };
}
