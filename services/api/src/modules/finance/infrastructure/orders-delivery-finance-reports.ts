import { Injectable } from '@nestjs/common';
import { Money } from '@common/money/money';
import { ReadCodTotalsUseCase } from '@modules/delivery';
import { GetHandedOverVatUseCase } from '@modules/orders';
import type { CodTotals } from '../domain/cod-totals.type';
import type { FinanceReports } from '../domain/ports/finance-reports.port';
import type { VatDay } from '../domain/vat-day.type';

/** `FinanceReports` on orders' `GetHandedOverVatUseCase` and delivery's `ReadCodTotalsUseCase`. */
@Injectable()
export class OrdersDeliveryFinanceReports implements FinanceReports {
  constructor(
    private readonly vat: GetHandedOverVatUseCase,
    private readonly cash: ReadCodTotalsUseCase,
  ) {}

  async vatByDay(from: string, to: string): Promise<VatDay[]> {
    return (await this.vat.execute(from, to)).map((day) => ({
      date: day.date,
      orders: day.orders,
      total: Money.of(day.totalHalalas),
      vat: Money.of(day.vatHalalas),
    }));
  }

  async cod(from: string, to: string): Promise<CodTotals> {
    const totals = await this.cash.execute(from, to);
    return {
      shipments: totals.shipments,
      collected: Money.of(totals.collectedHalalas),
      settled: Money.of(totals.settledHalalas),
    };
  }
}
