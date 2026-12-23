import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { FieldError } from '@common/errors/field-error.type';
import { Money } from '@common/money/money';
import { checkOccasionDay } from '../domain/check-occasion-day';
import { countOccasionCarcasses } from '../domain/count-occasion-carcasses';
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
import type { OccasionDraftCommand } from './occasion-draft-command.type';
import type { PreparedOccasionDraft } from './prepared-occasion-draft.type';
import { readOccasionDayRules } from './read-occasion-day-rules';

/**
 * Checks and prices a request as `POST` and `/estimate` both do (contract §5.1), in this
 * order, the first failure answered:
 * 1. ORDERING_PAUSED while ordering is paused.
 * 2. VALIDATION_FAILED on `typeId` (`exists`) for an unknown type, on `window`
 *    (`isArrivalWindow`) for a window not in the settings' `arrivalWindows`.
 * 3. OCCASION_PRODUCT_NOT_OFFERED (`details.productId`) for a product not in `productIds`.
 * 4. FULFILMENT_NOT_SUPPORTED (`details.lineIndex`) for a cook dish on a pickup, then
 *    COOK_OPTION_INVALID (`details.lineIndex`) for any cook dish (until #126 merges).
 * 5. Delivery: NOT_FOUND for another customer's address, ADDRESS_NOT_COVERED outside every zone.
 * 6. The catalog's refusal of a line by its own code (`details.lineIndex`).
 * 7. DAY_NOT_AVAILABLE (`details.reason`) or DAY_FULL for the event day; capacity is
 *    only checked, the hold is at the first payment (#122).
 * The lines are priced at their estimate (`unit` = `estimateUnit`), the delivery is the
 * operations fee, 0 for pickup.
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
    command: OccasionDraftCommand,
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
    if ((await this.types.find(command.typeId)) === null) {
      invalid.push({ field: 'typeId', constraints: ['exists'] });
    }
    const { start, end } = command.window;
    if (
      !settings.arrivalWindows.some((w) => w.start === start && w.end === end)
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
    // Until #126 (kitchens) merges, no product has a cook option.
    const cooked = command.lines.findIndex((line) => line.cookDishId !== null);
    if (cooked !== -1) {
      throw new AppError(ErrorCode.COOK_OPTION_INVALID, {
        details: { lineIndex: cooked },
      });
    }
    const address = await this.addressOf(command);
    const lines = await this.priceLines(command);
    const problem = checkOccasionDay(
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
      draft: {
        userId: command.userId,
        typeId: command.typeId,
        hostName: command.hostName,
        guestCount: command.guestCount,
        eventDate: command.eventDate,
        window: { start, end },
        fulfilment: command.fulfilment,
        address,
        savedAddressId: address === null ? null : command.addressId,
        locationNote: command.locationNote,
        notes: command.notes,
        lines,
        delivery:
          command.fulfilment === 'delivery'
            ? operations.deliveryFee
            : Money.zero(),
      },
    };
  }

  /** The delivery address snapshot; null for pickup. */
  private async addressOf(
    command: OccasionDraftCommand,
  ): Promise<OccasionAddressSnapshot | null> {
    if (command.fulfilment === 'pickup') return null;
    if (command.addressId === null) {
      throw new AppError(ErrorCode.VALIDATION_FAILED, {
        details: [{ field: 'addressId', constraints: ['isUuid'] }],
      });
    }
    const found = await this.addresses.addressOf(
      command.userId,
      command.addressId,
    );
    if (!found.isCovered) throw new AppError(ErrorCode.ADDRESS_NOT_COVERED);
    return found.address;
  }

  private async priceLines(
    command: OccasionDraftCommand,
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
        cookDishId: null,
        estimateUnit: quote.unit,
        unit: quote.unit,
        cookExtraPerUnit: Money.zero(),
        names: quote.names,
      };
    });
  }
}
