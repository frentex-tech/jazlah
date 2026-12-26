import type { SELLER_REJECTION_REASONS } from './seller-rejection-reasons.constants';

export type SellerRejectionReason = (typeof SELLER_REJECTION_REASONS)[number];
