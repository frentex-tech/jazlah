/**
 * The kind of order a product makes (KIT-API-1, `products.order_type`; the check
 * constraint allows these three of the orders' `order_type` enum): a cart's and an
 * order's type come from their lines.
 */
export type ProductOrderType = 'ready_meat' | 'cooked' | 'adha';
