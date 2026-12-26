import type { SellerApplicationStatus } from './seller-application-status.type';

/** The filters of `GET /v1/admin/feed/seller-applications` (contract §5.2); `q` matches the applicant name, mobile or business name. */
export type SellerApplicationFilter = Readonly<{
  status?: SellerApplicationStatus;
  q?: string;
}>;
