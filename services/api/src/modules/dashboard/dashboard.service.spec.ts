import type { CountStoreProductsUseCase } from '@modules/catalog';
import { Money } from '@common/money/money';
import type { ComplaintCountsService } from '@modules/complaints';
import type { CountPayoutsAwaitingApprovalUseCase } from '@modules/finance';
import type { CountCookingJobsWithoutKitchenUseCase } from '@modules/cooking';
import type {
  CountWaitingOrdersUseCase,
  GetOrderKpisUseCase,
  GetOrderOverviewUseCase,
  OrderKpis,
  OrderOverview,
} from '@modules/orders';
import type { UsersService } from '@modules/users';
import type { VendorDirectory } from '@modules/vendors';
import { DashboardService } from './dashboard.service';

function setUp(sales: OrderKpis['sales']) {
  const asked: { from: Date; to: Date }[] = [];
  const orderKpis = {
    execute: () => Promise.resolve({ sales, topProducts: [] }),
  } as unknown as GetOrderKpisUseCase;
  const users = {
    countCustomersCreated: (from: Date, to: Date) => {
      asked.push({ from, to });
      return Promise.resolve(2);
    },
  } as unknown as UsersService;
  const service = new DashboardService(
    {} as GetOrderOverviewUseCase,
    {} as VendorDirectory,
    orderKpis,
    users,
    {} as ComplaintCountsService,
    {} as CountPayoutsAwaitingApprovalUseCase,
    {} as CountCookingJobsWithoutKitchenUseCase,
    {} as CountWaitingOrdersUseCase,
    {} as CountStoreProductsUseCase,
  );
  return { service, asked };
}

const sales = (orders: number, totalHalalas: number, refundedHalalas = 0) => ({
  orders,
  totalHalalas,
  codOrders: 0,
  codTotalHalalas: 0,
  refundedHalalas,
});

describe('DashboardService.adminKpis', () => {
  it('nets the refunds and rounds the average down to the halala', async () => {
    const { service, asked } = setUp(sales(3, 100_000, 1_000));
    const kpis = await service.adminKpis('2026-12-01', '2026-12-31');
    expect(kpis).toMatchObject({
      grossSalesHalalas: 100_000,
      refundsHalalas: 1_000,
      netSalesHalalas: 99_000,
      averageOrderValueHalalas: 33_000,
      newCustomers: 2,
    });
    expect(asked).toEqual([
      {
        from: new Date('2026-11-30T21:00:00.000Z'),
        to: new Date('2026-12-31T21:00:00.000Z'),
      },
    ]);
  });

  it('rounds 10,000 over 3 orders down to 3,333', async () => {
    const { service } = setUp(sales(3, 10_000));
    expect(
      (await service.adminKpis('2026-12-01', '2026-12-01'))
        .averageOrderValueHalalas,
    ).toBe(3_333);
  });

  it('answers 0 for the average with no orders, or when a refund outweighs its order', async () => {
    const none = setUp(sales(0, 0));
    expect(
      (await none.service.adminKpis('2026-12-01', '2026-12-01'))
        .averageOrderValueHalalas,
    ).toBe(0);
    const refunded = setUp(sales(1, 5_000, 8_000));
    const kpis = await refunded.service.adminKpis('2026-12-01', '2026-12-01');
    expect(kpis.netSalesHalalas).toBe(-3_000);
    expect(kpis.averageOrderValueHalalas).toBe(0);
  });
});

describe('DashboardService.adminOverview', () => {
  it('counts the open complaints and the payouts awaiting approval in attention', async () => {
    const day = <T>(value: T) => ({
      today: value,
      yesterday: value,
      change: null,
    });
    const overview: OrderOverview = {
      orders: day(0),
      revenue: day(Money.of(0)),
      averageOrderValue: day(null),
      onTimeDeliveryPercent: day(null),
      ordersPerDay: [],
      todayByStatus: {} as OrderOverview['todayByStatus'],
      topVendors: [],
      lateOrders: 3,
    };
    const service = new DashboardService(
      {
        execute: () => Promise.resolve(overview),
      } as unknown as GetOrderOverviewUseCase,
      {
        namesOf: () => Promise.resolve(new Map()),
      } as unknown as VendorDirectory,
      {} as GetOrderKpisUseCase,
      {} as UsersService,
      {
        countOpen: () => Promise.resolve(2),
      } as unknown as ComplaintCountsService,
      {
        execute: () => Promise.resolve(1),
      } as unknown as CountPayoutsAwaitingApprovalUseCase,
      {
        execute: () => Promise.resolve(4),
      } as unknown as CountCookingJobsWithoutKitchenUseCase,
      {
        execute: (id: string) =>
          Promise.resolve(
            id === 'own'
              ? { count: 1, firstDate: '2026-11-22' }
              : { count: 0, firstDate: null },
          ),
      } as CountWaitingOrdersUseCase,
      {
        execute: (id: string) =>
          Promise.resolve(
            id === 'own'
              ? { total: 3, published: 1 }
              : { total: 0, published: 0 },
          ),
      } as CountStoreProductsUseCase,
    );
    expect(await service.vendorOverview('own', '7d')).toMatchObject({
      waitingOrders: { count: 1, firstDate: '2026-11-22' },
      products: { total: 3, published: 1 },
    });
    expect(await service.vendorOverview('empty', '7d')).toMatchObject({
      waitingOrders: { count: 0, firstDate: null },
      products: { total: 0, published: 0 },
    });

    const { attention } = await service.adminOverview('7d');

    expect(attention).toEqual({
      openComplaints: 2,
      lateShipments: 3,
      payoutsAwaitingApproval: 1,
      cookingJobsWithoutKitchen: 4,
    });
  });
});
