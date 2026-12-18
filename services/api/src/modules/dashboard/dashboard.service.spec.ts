import type {
  GetOrderKpisUseCase,
  GetOrderOverviewUseCase,
  OrderKpis,
} from '@modules/orders';
import type { PaymentRepository } from '@modules/payments';
import type { UsersService } from '@modules/users';
import type { VendorDirectory } from '@modules/vendors';
import { DashboardService } from './dashboard.service';

function setUp(sales: OrderKpis['sales'], refundsHalalas: number) {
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
  const payments = {
    sumCompletedRefunds: () => Promise.resolve(refundsHalalas),
  } as unknown as PaymentRepository;
  const service = new DashboardService(
    {} as GetOrderOverviewUseCase,
    {} as VendorDirectory,
    orderKpis,
    users,
    payments,
  );
  return { service, asked };
}

const sales = (orders: number, totalHalalas: number) => ({
  orders,
  totalHalalas,
  codOrders: 0,
  codTotalHalalas: 0,
});

describe('DashboardService.adminKpis', () => {
  it('nets the refunds and rounds the average down to the halala', async () => {
    const { service, asked } = setUp(sales(3, 100_000), 1_000);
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
    const { service } = setUp(sales(3, 10_000), 0);
    expect(
      (await service.adminKpis('2026-12-01', '2026-12-01'))
        .averageOrderValueHalalas,
    ).toBe(3_333);
  });

  it('answers 0 for the average with no orders, or when refunds outweigh the sales', async () => {
    const none = setUp(sales(0, 0), 0);
    expect(
      (await none.service.adminKpis('2026-12-01', '2026-12-01'))
        .averageOrderValueHalalas,
    ).toBe(0);
    const refunded = setUp(sales(1, 5_000), 8_000);
    const kpis = await refunded.service.adminKpis('2026-12-01', '2026-12-01');
    expect(kpis.netSalesHalalas).toBe(-3_000);
    expect(kpis.averageOrderValueHalalas).toBe(0);
  });
});
