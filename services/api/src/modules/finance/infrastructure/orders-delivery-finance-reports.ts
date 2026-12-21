import { Injectable } from '@nestjs/common';
import { Money } from '@common/money/money';
import { VAT_IN_GROSS } from '@common/money/vat.constants';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import { ReadCodTotalsUseCase } from '@modules/delivery';
import {
  FilterHandedOverOrdersUseCase,
  GetHandedOverVatUseCase,
} from '@modules/orders';
import { ListRefundsBetweenUseCase } from '@modules/refunds';
import type { CodTotals } from '../domain/cod-totals.type';
import type { FinanceReports } from '../domain/ports/finance-reports.port';
import type { RefundVatDay } from '../domain/refund-vat-day.type';
import type { VatDay } from '../domain/vat-day.type';

/** `FinanceReports` on orders' `GetHandedOverVatUseCase` and `FilterHandedOverOrdersUseCase`, refunds' `ListRefundsBetweenUseCase` and delivery's `ReadCodTotalsUseCase`. */
@Injectable()
export class OrdersDeliveryFinanceReports implements FinanceReports {
  constructor(
    private readonly vat: GetHandedOverVatUseCase,
    private readonly cash: ReadCodTotalsUseCase,
    private readonly refunds: ListRefundsBetweenUseCase,
    private readonly handedOver: FilterHandedOverOrdersUseCase,
  ) {}

  async vatByDay(from: string, to: string): Promise<VatDay[]> {
    return (await this.vat.execute(from, to)).map((day) => ({
      date: day.date,
      orders: day.orders,
      total: Money.of(day.totalHalalas),
      vat: Money.of(day.vatHalalas),
    }));
  }

  async refundVatByDay(from: string, to: string): Promise<RefundVatDay[]> {
    const refunds = await this.refunds.execute({
      from: RiyadhCalendar.startOf(from),
      to: RiyadhCalendar.startOf(RiyadhCalendar.addDays(to, 1)),
    });
    const handedOver = await this.handedOver.execute([
      ...new Set(refunds.map((refund) => refund.orderId)),
    ]);
    const days = new Map<string, { refunded: Money; vat: Money }>();
    for (const refund of refunds) {
      if (!handedOver.has(refund.orderId)) continue;
      const date = RiyadhCalendar.dateOf(refund.createdAt);
      const amount = Money.of(refund.amountHalalas);
      const day = days.get(date) ?? {
        refunded: Money.zero(),
        vat: Money.zero(),
      };
      days.set(date, {
        refunded: day.refunded.add(amount),
        vat: day.vat.add(
          amount.multiplyByFraction(
            VAT_IN_GROSS.numerator,
            VAT_IN_GROSS.denominator,
          ),
        ),
      });
    }
    return [...days].map(([date, day]) => ({ date, ...day }));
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
