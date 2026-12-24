import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { FieldError } from '@common/errors/field-error.type';
import { Money } from '@common/money/money';
import { checkOccasionDay } from '../domain/check-occasion-day';
import { countOccasionCarcasses } from '../domain/count-occasion-carcasses';
import { assertOccasionCookingIsolated } from '../domain/assert-occasion-cooking-isolated';
import { findPickupCookLine } from '../domain/find-pickup-cook-line';
import type { NewOccasionRequestLine } from '../domain/new-occasion-request-line.type';
import type { OccasionAddressSnapshot } from '../domain/occasion-address-snapshot.type';
import {
  OCCASION_ADDRESSES,
  type OccasionAddresses,
} from '../domain/ports/occasion-addresses.port';
import {
  OCCASION_CATALOG,
  type OccasionCatalog,
} from '../domain/ports/occasion-catalog.port';
import {
  OCCASION_DAY_BOOKINGS,
  type OccasionDayBookings,
} from '../domain/ports/occasion-day-bookings.port';
import {
  OCCASION_OPERATIONS,
  type OccasionOperationsSource,
} from '../domain/ports/occasion-operations.port';
import {
  OCCASION_SETTINGS,
  type OccasionSettingsRepository,
} from '../domain/ports/occasion-settings.repository.port';
import {
  OCCASION_TYPES,
  type OccasionTypeRepository,
} from '../domain/ports/occasion-type.repository.port';
import type { OccasionEstimateCommand } from './occasion-estimate-command.type';
import type { PreparedOccasionDraft } from './prepared-occasion-draft.type';
import { readOccasionDayRules } from './read-occasion-day-rules';

/**
 * Checks and prices a request as `POST` and `/estimate` both do (contract §5.1), in this
 * order, the first failure answered. A field an estimate leaves null is not checked
 * (steps 2, 5 and 7); `POST` sends them all.
 * 1. ORDERING_PAUSED while ordering is paused.
 * 2. VALIDATION_FAILED on `typeId` (`exists`) for an unknown type, on `window`
 *    (`isArrivalWindow`) for a window not in the settings' `arrivalWindows`.
 * 3. OCCASION_PRODUCT_NOT_OFFERED (`details.productId`) for a product not in `productIds`.
 * 4. FULFILMENT_NOT_SUPPORTED (`details.lineIndex`) for a cook dish on a pickup (cooking
 *    is delivery only); OCCASION_COOKING_MIXED (`details.lineIndex`) when cooked and raw
 *    lines meet (`assertOccasionCookingIsolated`).
 * 5. Delivery: NOT_FOUND for another customer's address, ADDRESS_NOT_COVERED outside every zone.
 * 6. The catalog's refusal of a line by its own code (`details.lineIndex`), COOK_OPTION_INVALID
 *    for a dish that is not a cook option of the product.
 * 7. DAY_NOT_AVAILABLE (`details.reason`) or DAY_FULL for the event day; capacity is
 *    only checked, the hold is at the first payment.
 * The lines are priced at their estimate (`unit` = `estimateUnit`), a cook dish at its
 * extra per animal (`cookExtraPerUnit`, kept by an admin quote), the delivery is the
 * operations fee (with or without an address), 0 for pickup.
 */
@Injectable()
export class PrepareOccasionDraftUseCase {
  constructor(
    @Inject(OCCASION_TYPES)
    private readonly types: Pick<OccasionTypeRepository, 'find'>,
    @Inject(OCCASION_SETTINGS)
    private readonly settings: Pick<OccasionSettingsRepository, 'get'>,
    @Inject(OCCASION_OPERATIONS)
    private readonly operations: OccasionOperationsSource,
    @Inject(OCCASION_DAY_BOOKINGS)
    private readonly bookings: OccasionDayBookings,
    @Inject(OCCASION_ADDRESSES) private readonly addresses: OccasionAddresses,
    @Inject(OCCASION_CATALOG) private readonly catalog: OccasionCatalog,
  ) {}

  async execute(
    command: OccasionEstimateCommand,
    now: Date,
  ): Promise<PreparedOccasionDraft> {
    const { rules, operations, settings } = await readOccasionDayRules(
      {
        operations: this.operations,
        settings: this.settings,
        bookings: this.bookings,
      },
      command.fulfilment,
      now,
    );
    if (operations.isPaused) throw new AppError(ErrorCode.ORDERING_PAUSED);
    const invalid: FieldError[] = [];
    if (
      command.typeId !== null &&
      (await this.types.find(command.typeId)) === null
    ) {
      invalid.push({ field: 'typeId', constraints: ['exists'] });
    }
    const { window } = command;
    if (
      window !== null &&
      !settings.arrivalWindows.some(
        (w) => w.start === window.start && w.end === window.end,
      )
    ) {
      invalid.push({ field: 'window', constraints: ['isArrivalWindow'] });
    }
    if (invalid.length > 0) {
      throw new AppError(ErrorCode.VALIDATION_FAILED, { details: invalid });
    }
    const notOffered = command.lines.find(
      (line) => !settings.productIds.includes(line.productId),
    );
    if (notOffered !== undefined) {
      throw new AppError(ErrorCode.OCCASION_PRODUCT_NOT_OFFERED, {
        details: { productId: notOffered.productId },
      });
    }
    const pickupCook = findPickupCookLine(command.lines, command.fulfilment);
    if (pickupCook !== null) {
      throw new AppError(ErrorCode.FULFILMENT_NOT_SUPPORTED, {
        details: { lineIndex: pickupCook },
      });
    }
    assertOccasionCookingIsolated(command.lines);
    const address = await this.addressOf(command);
    const lines = await this.priceLines(command);
    const problem =
      command.eventDate === null
        ? null
        : checkOccasionDay(
            rules,
            command.eventDate,
            countOccasionCarcasses(lines),
          );
    if (problem === 'FULL') throw new AppError(ErrorCode.DAY_FULL);
    if (problem !== null) {
      throw new AppError(ErrorCode.DAY_NOT_AVAILABLE, {
        details: { reason: problem },
      });
    }
    return {
      settings,
      lines,
      address,
      delivery:
        command.fulfilment === 'delivery'
          ? operations.deliveryFee
          : Money.zero(),
    };
  }

  /** The delivery address snapshot; null for pickup or without `addressId`. */
  private async addressOf(
    command: OccasionEstimateCommand,
  ): Promise<OccasionAddressSnapshot | null> {
    if (command.fulfilment === 'pickup' || command.addressId === null)
      return null;
    const found = await this.addresses.addressOf(
      command.userId,
      command.addressId,
    );
    if (!found.isCovered) throw new AppError(ErrorCode.ADDRESS_NOT_COVERED);
    return found.address;
  }

  private async priceLines(
    command: OccasionEstimateCommand,
  ): Promise<NewOccasionRequestLine[]> {
    const quotes = await this.catalog.priceLines(command.lines);
    return command.lines.map((line, lineIndex) => {
      const quote = quotes[lineIndex];
      if (
        quote === undefined ||
        quote.names === null ||
        quote.refusal !== null
      ) {
        throw new AppError(ErrorCode[quote?.refusal ?? 'PRODUCT_UNAVAILABLE'], {
          details: { lineIndex },
        });
      }
      return {
        productId: line.productId,
        sizeId: line.sizeId,
        quantity: line.quantity,
        cuttingStyleId: quote.cuttingStyleId,
        packaging: quote.packaging,
        exclusionItemIds: [...line.exclusionItemIds],
        cookDishId: line.cookDishId,
        estimateUnit: quote.unit,
        unit: quote.unit,
        cookExtraPerUnit: quote.cookExtra,
        names: quote.names,
      };
    });
  }
}
