import { Inject, Injectable } from '@nestjs/common';
import type { CalendarDate } from '@common/time/calendar-date.type';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import { TransactionRunner } from '@infra/database/transaction-runner';
import type { CodTotals } from '../domain/cod-totals.type';
import {
  SHIPMENT_REPOSITORY,
  type ShipmentRepository,
} from '../domain/ports/shipment.repository.port';

/**
 * Cash collected by couriers in Riyadh days `from` to `to`, both included, and the part
 * in a settled COD settlement (exported for finance's COD report), from one snapshot.
 * Reads only.
 */
@Injectable()
export class ReadCodTotalsUseCase {
  constructor(
    @Inject(SHIPMENT_REPOSITORY)
    private readonly shipments: Pick<ShipmentRepository, 'codTotals'>,
    @Inject(TransactionRunner)
    private readonly transactions: Pick<TransactionRunner, 'run'>,
  ) {}

  execute(from: CalendarDate, to: CalendarDate): Promise<CodTotals> {
    return this.transactions.run(
      () =>
        this.shipments.codTotals(
          RiyadhCalendar.startOf(from),
          RiyadhCalendar.startOf(RiyadhCalendar.addDays(to, 1)),
        ),
      { isolationLevel: 'RepeatableRead' },
    );
  }
}
