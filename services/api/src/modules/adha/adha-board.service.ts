import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { Language } from '@common/i18n/language.type';
import type { CsvLanguage } from '@common/text/csv-language.type';
import type { CalendarDate } from '@common/time/calendar-date.type';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { ReadAdhaProductsUseCase } from '@modules/catalog';
import { ListAdhaOrdersUseCase, SumAdhaBookingsUseCase } from '@modules/orders';
import { AdhaSlotBookingsService } from '@modules/scheduling';
import { VendorDirectory } from '@modules/vendors';
import { adhaExportFileNameOf } from './adha-export-file-name-of';
import type { AdhaSeasonRow } from './adha-season-row.type';
import { AdhaSeasonService } from './adha-season.service';
import type { AdhaBoardResponseDto } from './dto/adha-board-response.dto';
import type { AdhaExportResponseDto } from './dto/adha-export-response.dto';
import { toAdhaBoardResponse } from './to-adha-board-response';
import { toAdhaDayCsv } from './to-adha-day-csv';
import { toCalendarDate } from './to-calendar-date';

/**
 * The season's daily board and slaughter list (ADH-API-1 #131, contract §5): the
 * board's booked from scheduling's slot bookings (what the customer's remaining counts, so
 * a carcass kept by an order cancelled after preparing stays booked), its meat types and
 * the list from the orders holding its slots (the orders module's reads: not cancelled,
 * an unpaid order past its expiry left out), the catalog's Adha products (who participates, each
 * product's meat type) and the vendors' names. NOT_FOUND before the first save.
 */
@Injectable()
export class AdhaBoardService {
  constructor(
    private readonly seasons: AdhaSeasonService,
    private readonly bookings: SumAdhaBookingsUseCase,
    private readonly slotBookings: AdhaSlotBookingsService,
    private readonly orders: ListAdhaOrdersUseCase,
    private readonly products: ReadAdhaProductsUseCase,
    private readonly vendors: VendorDirectory,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async board(
    vendorId: string | undefined,
    lang: Language,
  ): Promise<AdhaBoardResponseDto> {
    const season = await this.saved();
    const slotIds = slotIdsOf(season.days);
    const [sums, booked] = await Promise.all([
      this.bookings.execute({ slotIds, vendorId }),
      this.slotBookings.bookedByVendorOf(slotIds, vendorId),
    ]);
    const products = await this.products.execute();
    const participating = [
      ...new Set(
        products
          .filter((product) => product.isVisible)
          .map((product) => product.vendorId),
      ),
    ];
    // Products booked but since removed from the catalog's Adha list count as no meat type.
    const meatTypes = new Map(
      products.map((product) => [product.id, product.meatType]),
    );
    const vendorIds = [
      ...new Set([
        ...(vendorId === undefined ? participating : [vendorId]),
        ...sums.map((sum) => sum.vendorId),
        ...booked.map((row) => row.vendorId),
      ]),
    ];
    const names = await this.vendors.namesOf(vendorIds);
    return toAdhaBoardResponse({
      season,
      now: this.clock.now(),
      vendorId: vendorId ?? null,
      participatingVendorIds: participating,
      booked,
      sums,
      meatTypes,
      vendorNames: new Map([...names].map(([id, name]) => [id, name[lang]])),
    });
  }

  /** The slaughter list of one season day (contract §5.2); NOT_FOUND when `date` is not one. */
  async export(
    date: CalendarDate,
    vendorId: string | undefined,
    lang: CsvLanguage,
  ): Promise<AdhaExportResponseDto> {
    const season = await this.saved();
    const day = season.days.find(
      (saved) => toCalendarDate(saved.date) === date,
    );
    if (day === undefined) throw new AppError(ErrorCode.NOT_FOUND);
    const orders = await this.orders.execute({
      slotIds: slotIdsOf([day]),
      vendorId,
    });
    return {
      fileName: adhaExportFileNameOf(date, vendorId),
      content: toAdhaDayCsv(
        orders,
        new Map(day.slots.map((slot) => [slot.id, slot])),
        lang,
        vendorId === undefined,
      ),
    };
  }

  private async saved(): Promise<AdhaSeasonRow> {
    const season = await this.seasons.readRow();
    if (season === null) throw new AppError(ErrorCode.NOT_FOUND);
    return season;
  }
}

function slotIdsOf(days: AdhaSeasonRow['days']): string[] {
  return days.flatMap((day) => day.slots.map((slot) => slot.id));
}
