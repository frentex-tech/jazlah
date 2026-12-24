import type { Money } from '@common/money/money';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import type { Order } from '../order.type';
import type { OrderDraft } from '../order-draft.type';
import type { OrderExportRow } from '../order-export-row.type';
import type { OrderListFilter } from '../order-list-filter.type';
import type { OrderSummary } from '../order-summary.type';
import type { OrderStatusChange } from '../order-status-change.type';
import type { TimeWindow } from '../time-window.type';

/** Injection token of the OrderRepository. */
export const ORDER_REPOSITORY = Symbol('ORDER_REPOSITORY');

/** Where orders are kept (tables `orders`, `order_items`, `order_status_history`, `order_number_counters`). */
export interface OrderRepository {
  /** Moves the order to `date` and `window`, and to `adhaSlotId` (null for every order but an Adha one). */
  reschedule(
    id: string,
    date: string,
    window: TimeWindow | null,
    adhaSlotId: string | null,
  ): Promise<Order>;
  /**
   * The next order sequence of the Riyadh day, from 1: one atomic upsert, so two
   * concurrent orders never get one number. Call inside `TransactionRunner.run`: the
   * counter row stays locked until the order commits, so numbers have no gaps.
   */
  nextSequence(day: string): Promise<number>;

  /** Saves the order with its lines and its first history row. Call inside the placing transaction. */
  create(draft: OrderDraft): Promise<Order>;

  /** The order of this customer, or null (the order of another customer is not found either). */
  findOfCustomer(userId: string, id: string): Promise<Order | null>;

  /** The order of this store, or null (the order of another store is not found either). */
  findOfVendor(vendorId: string, id: string): Promise<Order | null>;

  /** The order, whoever placed it, or null. Only for callers that see every order. */
  findById(id: string): Promise<Order | null>;

  /** Locks the order row for a transition; a vendor's lookup is scoped to its own store. */
  lockForWrite(id: string, vendorId?: string): Promise<Order | null>;

  /** Sets what the wallet paid, what came back, and what of that came back after the order was paid. Call after `lockForWrite`, in its transaction. */
  setWalletParts(
    id: string,
    wallet: Money,
    walletRestored: Money,
    walletGivenBack: Money,
  ): Promise<Order>;

  /** Sets the admin team's internal note (null clears it). Call after `lockForWrite`, in its transaction. */
  setInternalNote(id: string, note: string | null): Promise<Order>;

  /** Sets the cash part of a card-paid order (`codPart`, `SetOrderCashPartUseCase`); under the order's lock. */
  setCodPart(id: string, amount: Money): Promise<Order>;

  /** Sets `refundPending` (`SyncRefundPendingUseCase`); under the order's lock. */
  setRefundPending(id: string, amount: Money): Promise<void>;

  /** Up to `limit` unpaid orders past their `expiresAt` at `now` still holding a wallet part, oldest first. */
  overdueHoldingWallet(now: Date, limit: number): Promise<string[]>;

  lockExpiredForDay(
    vendorId: string,
    day: string,
    now: Date,
  ): Promise<string[]>;

  expiredCapacity(
    vendorId: string,
    from: string,
    to: string,
    now: Date,
  ): Promise<{ date: string; orders: number; carcasses: number }[]>;

  /**
   * The carcasses of the vendor's unpaid Adha orders past their `expiresAt` at `now`, by
   * slot, among `slotIds` (#131): still counted in `adha_slot_bookings` until expired on
   * read, so the slot's remaining leaves them out. Slots without one are left out.
   */
  expiredAdhaCarcasses(
    vendorId: string,
    slotIds: readonly string[],
    now: Date,
  ): Promise<Map<string, number>>;

  /** Updates the status and inserts its one history row at the same timestamp. */
  transition(change: OrderStatusChange): Promise<Order>;

  /** One page of the orders matching `filter`, newest first (keyset: createdAt, then id). */
  list(filter: OrderListFilter, page: PageRequest): Promise<Page<OrderSummary>>;

  /**
   * Every order matching `filter`, oldest first (createdAt, then id), unpaged: for the
   * admin board (one fulfilment day) and the CSV export (at most 31 days).
   */
  listOldestFirst(filter: OrderListFilter): Promise<OrderSummary[]>;

  /** As listOldestFirst, with each order's money: the admin's CSV export (QA M-13). */
  listForExport(filter: OrderListFilter): Promise<OrderExportRow[]>;
}
