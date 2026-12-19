import { Inject, Injectable } from '@nestjs/common';
import type { CalendarDate } from '@common/time/calendar-date.type';
import { RiyadhCalendar } from '@common/time/riyadh-calendar';
import type { HandedOverVat } from '../domain/handed-over-vat.type';
import {
  ORDER_STATS_REPOSITORY,
  type OrderStatsRepository,
} from '../domain/ports/order-stats.repository.port';

/**
 * Orders delivered or collected per Riyadh day from `from` to `to`, both included, with
 * their totals and VAT as charged (finance's VAT report); days without any are left
 * out. The caller has checked the range. Reads only.
 */
@Injectable()
export class GetHandedOverVatUseCase {
  constructor(
    @Inject(ORDER_STATS_REPOSITORY)
    private readonly stats: Pick<OrderStatsRepository, 'vatByDay'>,
  ) {}

  async execute(
    from: CalendarDate,
    to: CalendarDate,
  ): Promise<HandedOverVat[]> {
    const rows = await this.stats.vatByDay(
      RiyadhCalendar.startOf(from),
      RiyadhCalendar.startOf(RiyadhCalendar.addDays(to, 1)),
    );
    return rows
      .map(({ dayIndex, ...row }) => ({
        ...row,
        date: RiyadhCalendar.addDays(from, dayIndex),
      }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }
}
