import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import { keysetPage } from '@common/pagination/keyset-page.fake';
import type { Page } from '@common/pagination/page.type';
import type { PageRequest } from '@common/pagination/page-request.type';
import type { CodTotals } from '../cod-totals.type';
import type { CodOutstanding } from '../cod-outstanding.type';
import type { CodSettlement } from '../cod-settlement.type';
import type { NewCodSettlement } from '../new-cod-settlement.type';
import type { NewShipment } from '../new-shipment.type';
import type { ShipmentRepository } from '../ports/shipment.repository.port';
import type { ShipmentStatus } from '../shipment-status.type';
import type { Shipment } from '../shipment.type';
import type { ShipmentListFilter } from '../shipment-list-filter.type';

/** Deterministic shipment storage, including append-only collections and batch membership. */
export class InMemoryShipmentRepository implements ShipmentRepository {
  readonly saved: Shipment[] = [];
  readonly settlements: CodSettlement[] = [];
  readonly collections: {
    shipmentId: string;
    amountHalalas: number;
    createdAt: Date;
  }[] = [];
  /** The order's delivery day (`yyyy-MM-dd`) by order id, which the orders module owns. */
  readonly deliveryDates = new Map<string, string>();

  find(id: string, vendorId?: string): Promise<Shipment | null> {
    return Promise.resolve(
      this.saved.find(
        (row) =>
          row.id === id &&
          (vendorId === undefined || row.vendorId === vendorId),
      ) ?? null,
    );
  }

  activeOfOrder(orderId: string): Promise<Shipment | null> {
    return Promise.resolve(
      this.saved.find((row) => row.orderId === orderId && row.active) ?? null,
    );
  }

  countOfOrder(orderId: string): Promise<number> {
    return Promise.resolve(
      this.saved.filter((row) => row.orderId === orderId).length,
    );
  }

  list(filter: ShipmentListFilter, page: PageRequest): Promise<Page<Shipment>> {
    const inDays = (orderId: string): boolean => {
      if (filter.from === undefined && filter.to === undefined) return true;
      const date = this.deliveryDates.get(orderId);
      return (
        date !== undefined &&
        (filter.from === undefined || date >= filter.from) &&
        (filter.to === undefined || date <= filter.to)
      );
    };
    return Promise.resolve(
      keysetPage(
        this.saved.filter(
          (row) =>
            (filter.vendorId === undefined ||
              row.vendorId === filter.vendorId) &&
            (filter.orderId === undefined || row.orderId === filter.orderId) &&
            (filter.statuses === undefined ||
              filter.statuses.includes(row.status)) &&
            inDays(row.orderId),
        ),
        page,
      ),
    );
  }

  create(input: NewShipment): Promise<Shipment> {
    if (this.saved.some((row) => row.orderId === input.orderId && row.active)) {
      return Promise.reject(new AppError(ErrorCode.CONFLICT));
    }
    const createdAt = new Date(
      Date.UTC(2026, 11, 3, 9, 0, 0, this.saved.length),
    );
    const shipment: Shipment = {
      ...input,
      id: `shipment-${this.saved.length + 1}`,
      orderNumber: `JZ-${input.orderId}`,
      deliveryDate: this.deliveryDates.get(input.orderId) ?? '2026-12-03',
      window: null,
      status: 'created',
      active: true,
      externalId: null,
      courierName: null,
      courierPhone: null,
      trackingUrl: null,
      lastLocation: null,
      dispatchStartedAt: null,
      dispatchedAt: null,
      createdAt,
      history: [
        { fromStatus: null, toStatus: 'created', actorId: null, createdAt },
      ],
    };
    this.saved.push(shipment);
    return Promise.resolve(shipment);
  }

  /** A test fixture with replaceable root facts; no production writer uses this method. */
  seed(input: Partial<NewShipment> = {}): Promise<Shipment> {
    return this.create({
      orderId: `order-${this.saved.length + 1}`,
      vendorId: 'vendor-1',
      provider: 'manual',
      codAmountHalalas: 1_001,
      attempts: 1,
      pickupPoint: {
        kind: 'vendor',
        id: 'vendor-1',
        name: 'Store',
        phone: null,
        latitude: null,
        longitude: null,
        address: null,
      },
      deliveryAddress: {
        name: 'Customer',
        phone: '+966500000001',
        latitude: 21.6,
        longitude: 39.9,
        city: null,
        district: null,
        street: null,
        building: null,
        instructions: null,
      },
      ...input,
    });
  }

  async change(
    id: string,
    status: ShipmentStatus,
    actorId: string | null,
    courier?: { courierName: string; courierPhone: string },
  ): Promise<Shipment> {
    const previous = await this.find(id);
    if (previous === null) throw new AppError(ErrorCode.NOT_FOUND);
    if (previous.status === status && courier === undefined) return previous;
    const createdAt = new Date(
      (previous.history.at(-1)?.createdAt.getTime() ??
        previous.createdAt.getTime()) + 1,
    );
    const updated: Shipment = {
      ...previous,
      ...courier,
      status,
      active: !['cancelled', 'returned', 'delivered'].includes(status),
      history: [
        ...previous.history,
        { fromStatus: previous.status, toStatus: status, actorId, createdAt },
      ],
    };
    this.saved[this.saved.findIndex((row) => row.id === id)] = updated;
    if (status === 'delivered' && updated.codAmountHalalas > 0) {
      if (this.collections.some((row) => row.shipmentId === id))
        throw new AppError(ErrorCode.CONFLICT);
      this.collections.push({
        shipmentId: id,
        amountHalalas: updated.codAmountHalalas,
        createdAt,
      });
    }
    return updated;
  }

  async claimDispatch(id: string): Promise<boolean> {
    const shipment = await this.find(id);
    if (
      shipment === null ||
      !shipment.active ||
      shipment.dispatchStartedAt !== null
    )
      return false;
    this.saved[this.saved.findIndex((row) => row.id === id)] = {
      ...shipment,
      dispatchStartedAt: new Date('2026-12-03T09:01:00Z'),
    };
    return true;
  }

  async recordDispatch(id: string, externalId: string | null): Promise<void> {
    const shipment = await this.find(id);
    if (shipment === null) throw new AppError(ErrorCode.NOT_FOUND);
    this.saved[this.saved.findIndex((row) => row.id === id)] = {
      ...shipment,
      externalId,
      dispatchedAt: new Date('2026-12-03T09:02:00Z'),
    };
  }

  outstanding(): Promise<CodOutstanding> {
    const items = this.collections.flatMap((collection) => {
      const shipment = this.saved.find(
        (row) => row.id === collection.shipmentId,
      );
      const settlement = this.settlements.find((row) =>
        row.shipmentIds.includes(collection.shipmentId),
      );
      if (shipment === undefined || settlement?.status === 'settled') return [];
      return [
        {
          ...collection,
          orderId: shipment.orderId,
          provider: shipment.provider,
          settlementId: settlement?.id ?? null,
        },
      ];
    });
    return Promise.resolve({
      items,
      totalHalalas: Money.sum(items.map((row) => Money.of(row.amountHalalas)))
        .halalas,
    });
  }

  collectedOf(orderId: string): Promise<number> {
    const ids = this.saved
      .filter((row) => row.orderId === orderId)
      .map((row) => row.id);
    return Promise.resolve(
      Money.sum(
        this.collections
          .filter((row) => ids.includes(row.shipmentId))
          .map((row) => Money.of(row.amountHalalas)),
      ).halalas,
    );
  }

  codTotals(from: Date, to: Date): Promise<CodTotals> {
    const inRange = this.collections.filter(
      (row) => row.createdAt >= from && row.createdAt < to,
    );
    const settled = inRange.filter((row) =>
      this.settlements.some(
        (settlement) =>
          settlement.status === 'settled' &&
          settlement.shipmentIds.includes(row.shipmentId),
      ),
    );
    return Promise.resolve({
      shipments: inRange.length,
      collectedHalalas: Money.sum(
        inRange.map((row) => Money.of(row.amountHalalas)),
      ).halalas,
      settledHalalas: Money.sum(
        settled.map((row) => Money.of(row.amountHalalas)),
      ).halalas,
    });
  }

  async createSettlement(input: NewCodSettlement): Promise<CodSettlement> {
    const selected = await Promise.all(
      input.shipmentIds.map((id) => this.find(id)),
    );
    if (selected.some((row) => row === null))
      throw new AppError(ErrorCode.NOT_FOUND);
    if (
      selected.some(
        (row) =>
          row?.status !== 'delivered' ||
          row.provider !== input.provider ||
          !this.collections.some(
            (collection) => collection.shipmentId === row.id,
          ) ||
          this.settlements.some((settlement) =>
            settlement.shipmentIds.includes(row.id),
          ),
      )
    )
      throw new AppError(ErrorCode.CONFLICT);
    if (
      this.settlements.some(
        (row) =>
          row.provider === input.provider && row.reference === input.reference,
      )
    )
      throw new AppError(ErrorCode.CONFLICT);
    const amounts = this.collections.filter((row) =>
      input.shipmentIds.includes(row.shipmentId),
    );
    const settlement: CodSettlement = {
      ...input,
      shipmentIds: [...input.shipmentIds],
      id: `settlement-${this.settlements.length + 1}`,
      totalHalalas: Money.sum(amounts.map((row) => Money.of(row.amountHalalas)))
        .halalas,
      status: 'pending',
      settledAt: null,
      createdAt: new Date('2026-12-03T10:00:00Z'),
    };
    this.settlements.push(settlement);
    return settlement;
  }

  settle(id: string): Promise<CodSettlement> {
    const index = this.settlements.findIndex((row) => row.id === id);
    const settlement = this.settlements[index];
    if (settlement === undefined)
      return Promise.reject(new AppError(ErrorCode.NOT_FOUND));
    const updated: CodSettlement =
      settlement.status === 'settled'
        ? settlement
        : {
            ...settlement,
            status: 'settled',
            settledAt: new Date('2026-12-03T11:00:00Z'),
          };
    this.settlements[index] = updated;
    return Promise.resolve(updated);
  }
}
