import { orderPaidParts } from '../order-paid-parts';
import { Money } from '@common/money/money';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { keysetPage } from '@common/pagination/keyset-page.fake';
import { PAST_ORDER_STATUSES } from '../past-order-statuses.constants';
import { FINAL_ORDER_STATUSES } from '../final-order-statuses.constants';
import type { Order } from '../order.type';
import type { OrderDraft } from '../order-draft.type';
import type { OrderExportRow } from '../order-export-row.type';
import type { OrderListFilter } from '../order-list-filter.type';
import type { OrderSummary } from '../order-summary.type';
import { ORDER_SUMMARY_ITEM_NAMES } from '../order-summary-item-names.constants';
import type { OrderStatusChange } from '../order-status-change.type';
import type { TimeWindow } from '../time-window.type';
import type { ActiveOrderLookup } from '../ports/active-order-lookup.port';
import type { OrderAddressUsage } from '../ports/order-address-usage.port';
import type { OrderRepository } from '../ports/order.repository.port';

/** `OrderRepository` in memory, for unit tests: sequences per day, orders by id. */
export class InMemoryOrderRepository
  implements OrderRepository, OrderAddressUsage, ActiveOrderLookup
{
  readonly saved: Order[] = [];
  reschedule(
    id: string,
    date: string,
    window: TimeWindow | null,
    adhaSlotId: string | null,
  ): Promise<Order> {
    const index = this.saved.findIndex((order) => order.id === id);
    const order = this.saved[index];
    if (order === undefined) throw new AppError(ErrorCode.NOT_FOUND);
    const updated = { ...order, fulfilmentDate: date, window, adhaSlotId };
    this.saved[index] = updated;
    return Promise.resolve(updated);
  }
  private readonly counters = new Map<string, number>();

  nextSequence(day: string): Promise<number> {
    const next = (this.counters.get(day) ?? 0) + 1;
    this.counters.set(day, next);
    return Promise.resolve(next);
  }

  lockExpiredForDay(
    vendorId: string,
    day: string,
    now: Date,
  ): Promise<string[]> {
    return Promise.resolve(
      this.saved
        .filter(
          (order) =>
            order.vendorId === vendorId &&
            order.fulfilmentDate === day &&
            order.status === 'pending_payment' &&
            order.expiresAt !== null &&
            order.expiresAt < now,
        )
        .map(({ id }) => id),
    );
  }

  expiredCapacity(vendorId: string, from: string, to: string, now: Date) {
    const counts = new Map<
      string,
      { date: string; orders: number; carcasses: number }
    >();
    for (const order of this.saved) {
      const date = order.fulfilmentDate;
      if (
        order.vendorId !== vendorId ||
        order.adhaSlotId !== null ||
        date < from ||
        date > to ||
        order.status !== 'pending_payment' ||
        order.expiresAt === null ||
        order.expiresAt >= now
      )
        continue;
      const count = counts.get(date) ?? { date, orders: 0, carcasses: 0 };
      count.orders += 1;
      count.carcasses += order.carcasses;
      counts.set(date, count);
    }
    return Promise.resolve([...counts.values()]);
  }

  expiredAdhaCarcasses(
    vendorId: string,
    slotIds: readonly string[],
    now: Date,
  ): Promise<Map<string, number>> {
    const sums = new Map<string, number>();
    for (const order of this.saved) {
      if (
        order.vendorId !== vendorId ||
        order.adhaSlotId === null ||
        !slotIds.includes(order.adhaSlotId) ||
        order.status !== 'pending_payment' ||
        order.expiresAt === null ||
        order.expiresAt >= now
      )
        continue;
      sums.set(
        order.adhaSlotId,
        (sums.get(order.adhaSlotId) ?? 0) + order.carcasses,
      );
    }
    return Promise.resolve(sums);
  }

  create(draft: OrderDraft): Promise<Order> {
    const { request, pricing } = draft;
    const order: Order = {
      id: `order-${this.saved.length + 1}`,
      number: draft.number,
      userId: request.userId,
      customer: request.customer,
      vendorId: request.vendorId,
      vendor: request.vendor,
      commissionBasisPoints: request.commissionBasisPoints,
      status: draft.status,
      slaughteredAt: null,
      expiresAt: draft.expiresAt,
      savedAddressId: request.savedAddressId,
      cancelReason: null,
      orderType: request.orderType,
      fulfilment: request.fulfilment,
      fulfilmentDate: request.fulfilmentDate,
      window: request.window,
      adhaSlotId: request.adhaSlotId,
      adhaCancelHoursBefore: request.adhaCancelHoursBefore ?? null,
      address: request.address,
      pickupPoint: request.pickupPoint,
      paymentMethod: request.paymentMethod,
      subtotal: pricing.subtotal,
      discount: pricing.discount,
      pointsDiscount: pricing.pointsDiscount,
      couponCode: request.couponCode,
      deliveryFee: pricing.deliveryFee,
      serviceFee: pricing.serviceFee,
      vat: pricing.vat,
      total: pricing.total,
      wallet: Money.zero(),
      walletRestored: Money.zero(),
      walletGivenBack: Money.zero(),
      carcasses: request.carcasses,
      occasionRequestId: request.occasionRequestId ?? null,
      reservedAnimalId: request.reservedAnimalId ?? null,
      deposit: pricing.deposit,
      visitFeeCredit: pricing.visitFeeCredit,
      codPart: Money.zero(),
      notes: request.notes,
      internalNote: null,
      refundPending: Money.zero(),
      items: request.lines.map((line, index) => ({
        id: `item-${index + 1}`,
        productId: line.productId,
        sizeId: line.sizeId,
        quantity: line.quantity,
        unitPrice: line.unitPrice,
        total: line.unitPrice.multiply(line.quantity),
        packaging: line.packaging,
        notes: line.notes,
        imageUrl: line.imageUrl,
        names: line.names,
      })),
      history: [draft.firstEntry],
      createdAt: draft.firstEntry.at,
    };
    this.saved.push(order);
    return Promise.resolve(order);
  }

  findOfCustomer(userId: string, id: string): Promise<Order | null> {
    return Promise.resolve(
      this.saved.find((order) => order.id === id && order.userId === userId) ??
        null,
    );
  }

  findOfVendor(vendorId: string, id: string): Promise<Order | null> {
    return Promise.resolve(
      this.saved.find(
        (order) => order.id === id && order.vendorId === vendorId,
      ) ?? null,
    );
  }

  findById(id: string): Promise<Order | null> {
    return Promise.resolve(this.saved.find((order) => order.id === id) ?? null);
  }

  lockForWrite(id: string, vendorId?: string): Promise<Order | null> {
    return Promise.resolve(
      this.saved.find(
        (order) =>
          order.id === id &&
          (vendorId === undefined || order.vendorId === vendorId),
      ) ?? null,
    );
  }

  setRefundPending(id: string, amount: Money): Promise<void> {
    const index = this.saved.findIndex((order) => order.id === id);
    const order = this.saved[index];
    if (order !== undefined)
      this.saved[index] = { ...order, refundPending: amount };
    return Promise.resolve();
  }

  setCodPart(id: string, amount: Money): Promise<Order> {
    const index = this.saved.findIndex((order) => order.id === id);
    const order = this.saved[index];
    if (order === undefined) {
      return Promise.reject(new AppError(ErrorCode.NOT_FOUND));
    }
    const updated: Order = { ...order, codPart: amount };
    this.saved[index] = updated;
    return Promise.resolve(updated);
  }

  setInternalNote(id: string, note: string | null): Promise<Order> {
    const index = this.saved.findIndex((order) => order.id === id);
    const order = this.saved[index];
    if (order === undefined) {
      return Promise.reject(new AppError(ErrorCode.NOT_FOUND));
    }
    const updated: Order = { ...order, internalNote: note };
    this.saved[index] = updated;
    return Promise.resolve(updated);
  }

  setWalletParts(
    id: string,
    wallet: Money,
    walletRestored: Money,
    walletGivenBack: Money,
  ): Promise<Order> {
    const index = this.saved.findIndex((order) => order.id === id);
    const order = this.saved[index];
    if (order === undefined) {
      return Promise.reject(new AppError(ErrorCode.NOT_FOUND));
    }
    const updated: Order = {
      ...order,
      wallet,
      walletRestored,
      walletGivenBack,
    };
    this.saved[index] = updated;
    return Promise.resolve(updated);
  }

  overdueHoldingWallet(now: Date, limit: number): Promise<string[]> {
    return Promise.resolve(
      this.saved
        .filter(
          (order) =>
            order.status === 'pending_payment' &&
            order.expiresAt !== null &&
            order.expiresAt < now &&
            order.wallet.isGreaterThan(order.walletRestored),
        )
        .slice(0, limit)
        .map((order) => order.id),
    );
  }

  transition(change: OrderStatusChange): Promise<Order> {
    const index = this.saved.findIndex((order) => order.id === change.orderId);
    const order = this.saved[index];
    if (order === undefined) {
      return Promise.reject(new AppError(ErrorCode.NOT_FOUND));
    }
    const updated: Order = {
      ...order,
      status: change.to,
      slaughteredAt: change.slaughteredAt ?? order.slaughteredAt,
      cancelReason:
        change.to === 'cancelled' ? change.note : order.cancelReason,
      history: [
        ...order.history,
        {
          from: change.from,
          to: change.to,
          actorType: change.actorType,
          actorId: change.actorId,
          note: change.note,
          at: change.at,
        },
      ],
    };
    this.saved[index] = updated;
    return Promise.resolve(updated);
  }

  isLocked(userId: string, addressId: string): Promise<boolean> {
    return Promise.resolve(
      this.saved.some(
        (order) =>
          order.userId === userId &&
          order.savedAddressId === addressId &&
          !FINAL_ORDER_STATUSES.includes(order.status),
      ),
    );
  }

  hasActiveOrders(userId: string): Promise<boolean> {
    return Promise.resolve(
      this.saved.some(
        (order) =>
          order.userId === userId &&
          !FINAL_ORDER_STATUSES.includes(order.status),
      ),
    );
  }

  list(
    filter: OrderListFilter,
    page: PageRequest,
  ): Promise<Page<OrderSummary>> {
    const found = keysetPage(this.matching(filter), page);
    return Promise.resolve({
      items: found.items.map((order) => this.toSummary(order)),
      nextCursor: found.nextCursor,
    });
  }

  listOldestFirst(filter: OrderListFilter): Promise<OrderSummary[]> {
    return Promise.resolve(
      this.matching(filter)
        .sort(
          (a, b) =>
            a.createdAt.getTime() - b.createdAt.getTime() ||
            a.id.localeCompare(b.id),
        )
        .map((order) => this.toSummary(order)),
    );
  }

  async listForExport(filter: OrderListFilter): Promise<OrderExportRow[]> {
    const ids = new Map(this.saved.map((order) => [order.id, order]));
    return (await this.listOldestFirst(filter)).map((summary) => {
      const order = ids.get(summary.id)!;
      return {
        ...summary,
        subtotal: order.subtotal,
        discount: order.discount,
        pointsDiscount: order.pointsDiscount,
        deliveryFee: order.deliveryFee,
        vat: order.vat,
        ...orderPaidParts(order, order.history),
      };
    });
  }

  private matching(filter: OrderListFilter): Order[] {
    const search = filter.search?.toLowerCase();
    const { placed } = filter;
    return this.saved.filter(
      (order) =>
        (filter.userId === undefined || order.userId === filter.userId) &&
        (filter.vendorId === undefined || order.vendorId === filter.vendorId) &&
        (filter.status === undefined || order.status === filter.status) &&
        (filter.refundPending !== true || order.refundPending.halalas > 0) &&
        (filter.paymentMethod === undefined ||
          order.paymentMethod === filter.paymentMethod) &&
        (filter.fulfilmentDate === undefined ||
          order.fulfilmentDate === filter.fulfilmentDate) &&
        (placed === undefined ||
          (order.createdAt >= placed.from && order.createdAt < placed.to)) &&
        (filter.scope === undefined ||
          PAST_ORDER_STATUSES.some((status) => status === order.status) ===
            (filter.scope === 'past')) &&
        (search === undefined ||
          order.number.toLowerCase().includes(search) ||
          order.customer.name.toLowerCase().includes(search) ||
          order.customer.phone.includes(search)),
    );
  }

  private toSummary(order: Order): OrderSummary {
    return {
      id: order.id,
      number: order.number,
      userId: order.userId,
      customer: order.customer,
      vendorId: order.vendorId,
      vendor: order.vendor,
      status: order.status,
      orderType: order.orderType,
      fulfilment: order.fulfilment,
      fulfilmentDate: order.fulfilmentDate,
      paymentMethod: order.paymentMethod,
      total: order.total,
      occasionRequestId: order.occasionRequestId,
      reservedAnimalId: order.reservedAnimalId,
      deposit: order.deposit,
      visitFeeCredit: order.visitFeeCredit,
      itemCount: order.items.length,
      itemNames: order.items
        .slice(0, ORDER_SUMMARY_ITEM_NAMES)
        .map((item) => item.names.name),
      // No cooking module here: an order with a cooked line stands for one with a job.
      hasCookingJob: order.items.some((item) => item.names.cook !== null),
      firstItemImageUrl: order.items[0]?.imageUrl ?? null,
      refundPending: order.refundPending,
      createdAt: order.createdAt,
    };
  }
}
