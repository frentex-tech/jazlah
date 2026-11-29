import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { LocalizedText } from '@common/i18n/localized-text.type';
import type { Money } from '@common/money/money';
import type { CartFulfilment } from './cart-fulfilment.type';
import { CART_LIMITS } from './cart-limits.constants';
import type { CartLine } from './cart-line.type';
import type { LineChoice } from './line-choice.type';
import type { LineDisplay } from './line-display.type';

/**
 * A customer's cart (CRT-API-1, FR-CRT-01): lines of one store, each a choice with its
 * quantity and the unit price the customer accepted. The rules every write keeps:
 *
 * - **One store.** A line of another store is CART_VENDOR_MISMATCH
 *   (`details.vendorId`, `details.vendorName`: the cart's store) unless the customer
 *   agreed to replace the cart.
 * - **One line per choice.** The same choice (`configurationKey`) adds to its line; past
 *   99 it is VALIDATION_FAILED on `quantity` (`max`), nothing changed (a guest merge caps
 *   at 99 instead).
 * - **The accepted price.** Adding or changing a line takes today's price: that is how a
 *   customer accepts a changed price.
 * - **One coupon**, kept by its code and checked whenever the cart is priced; an
 *   empty cart has none.
 * - An empty cart has no store and no fulfilment; replacing the store drops the
 *   fulfilment too (another store's days differ). The fulfilment is set only after the
 *   checks of `SetCartFulfilmentUseCase`.
 */
export class Cart {
  private constructor(
    readonly id: string | null,
    readonly userId: string,
    private storeId: string | null,
    private items: CartLine[],
    private chosen: CartFulfilment | null,
    private coupon: string | null,
  ) {}

  /** A cart as saved. */
  static restore(
    id: string,
    userId: string,
    vendorId: string | null,
    lines: readonly CartLine[],
    fulfilment: CartFulfilment | null = null,
    couponCode: string | null = null,
  ): Cart {
    return new Cart(id, userId, vendorId, [...lines], fulfilment, couponCode);
  }

  /** The cart of a customer who has none yet. */
  static empty(userId: string): Cart {
    return new Cart(null, userId, null, [], null, null);
  }

  /**
   * The key that names a choice: the same product, size, cutting style, packaging,
   * "without" items (in any order) and note are one line.
   */
  static configurationKey(choice: LineChoice): string {
    return JSON.stringify([
      choice.productId,
      choice.sizeId,
      choice.cuttingStyleId,
      choice.packaging,
      [...choice.exclusionItemIds].sort(),
      choice.notes,
    ]);
  }

  get vendorId(): string | null {
    return this.storeId;
  }

  get lines(): readonly CartLine[] {
    return this.items;
  }

  /** Null until chosen. */
  get fulfilment(): CartFulfilment | null {
    return this.chosen;
  }

  /** The applied coupon's code, upper case; null for none. Checked whenever the cart is priced. */
  get couponCode(): string | null {
    return this.coupon;
  }

  /** Applies the coupon `code` (upper case), replacing any; CART_EMPTY for an empty cart. The caller checks it applies. */
  applyCoupon(code: string): void {
    if (this.items.length === 0) {
      throw new AppError(ErrorCode.CART_EMPTY);
    }
    this.coupon = code;
  }

  /** Removes the coupon; none applied changes nothing. */
  removeCoupon(): void {
    this.coupon = null;
  }

  /** Sets the fulfilment the caller checked; CART_EMPTY for an empty cart. */
  setFulfilment(fulfilment: CartFulfilment): void {
    if (this.items.length === 0) {
      throw new AppError(ErrorCode.CART_EMPTY);
    }
    this.chosen = fulfilment;
  }

  /**
   * Adds `quantity` of `choice` at today's `unitPrice`. `vendorId` is the product's
   * store; `currentVendorName` is the cart's store name for the mismatch details.
   */
  add(
    item: Readonly<{
      choice: LineChoice;
      quantity: number;
      unitPrice: Money;
      vendorId: string;
      display: LineDisplay;
    }>,
    options: Readonly<{
      replaceCart: boolean;
      currentVendorName: LocalizedText | null;
    }>,
  ): void {
    if (this.storeId !== null && this.storeId !== item.vendorId) {
      if (!options.replaceCart) {
        throw new AppError(ErrorCode.CART_VENDOR_MISMATCH, {
          details: {
            vendorId: this.storeId,
            vendorName: options.currentVendorName,
          },
        });
      }
      this.items = [];
      this.chosen = null;
    }
    this.put(item, (quantity) => {
      Cart.assertQuantity(quantity);
      return quantity;
    });
    this.storeId = item.vendorId;
  }

  /**
   * Moves a guest cart in (CRT-API-1 merge): `lines` are the guest lines the catalog
   * accepts now, in the guest's order, at today's prices. The first line's store is the
   * guest cart's store; lines of another store are left out. An empty cart or one of that
   * store keeps its lines and the same choice sums its quantity, capped at 99 (never
   * refused); a cart of another store is replaced, its fulfilment dropped. Answers
   * whether it was replaced and how many lines were left out; no line, no change.
   */
  merge(
    lines: readonly Readonly<{
      choice: LineChoice;
      quantity: number;
      unitPrice: Money;
      vendorId: string;
      display: LineDisplay;
    }>[],
  ): { replaced: boolean; leftOut: number } {
    const vendorId = lines[0]?.vendorId;
    if (vendorId === undefined) {
      return { replaced: false, leftOut: 0 };
    }
    const ofStore = lines.filter((line) => line.vendorId === vendorId);
    const replaced = this.storeId !== null && this.storeId !== vendorId;
    if (replaced) {
      this.items = [];
      this.chosen = null;
    }
    for (const line of ofStore) {
      this.put(line, (quantity) => Math.min(quantity, CART_LIMITS.maxQuantity));
    }
    this.storeId = vendorId;
    return { replaced, leftOut: lines.length - ofStore.length };
  }

  /** Sets a line's quantity at today's price (accepting a changed price). NOT_FOUND for a line not in the cart. */
  changeQuantity(
    lineId: string,
    quantity: number,
    unitPrice: Money,
    display: LineDisplay,
  ): void {
    const line = this.lineOf(lineId);
    Cart.assertQuantity(quantity);
    this.items = this.items.map((other) =>
      other === line ? { ...line, quantity, unitPrice, display } : other,
    );
  }

  /** Removes a line; the last one leaves the cart without a store. NOT_FOUND for a line not in the cart. */
  remove(lineId: string): void {
    const line = this.lineOf(lineId);
    this.items = this.items.filter((other) => other !== line);
    if (this.items.length === 0) {
      this.storeId = null;
      this.chosen = null;
      this.coupon = null;
    }
  }

  /** Removes every line. */
  clear(): void {
    this.items = [];
    this.storeId = null;
    this.chosen = null;
    this.coupon = null;
  }

  /** The line `lineId`, or NOT_FOUND. */
  lineOf(lineId: string): CartLine {
    const line = this.items.find((other) => other.id === lineId);
    if (line === undefined) {
      throw new AppError(ErrorCode.NOT_FOUND);
    }
    return line;
  }

  /** Adds `item` to its choice's line (a new line when none), at its price; `total` turns the summed quantity into the one kept. */
  private put(
    item: Readonly<{
      choice: LineChoice;
      quantity: number;
      unitPrice: Money;
      display: LineDisplay;
    }>,
    total: (quantity: number) => number,
  ): void {
    const key = Cart.configurationKey(item.choice);
    const index = this.items.findIndex(
      (line) => Cart.configurationKey(line.choice) === key,
    );
    const existing = index === -1 ? undefined : this.items[index];
    const line: CartLine = {
      id: existing?.id ?? null,
      choice: item.choice,
      quantity: total((existing?.quantity ?? 0) + item.quantity),
      unitPrice: item.unitPrice,
      display: item.display,
    };
    this.items =
      index === -1
        ? [...this.items, line]
        : this.items.map((other, i) => (i === index ? line : other));
  }

  private static assertQuantity(quantity: number): void {
    if (quantity > CART_LIMITS.maxQuantity) {
      throw new AppError(ErrorCode.VALIDATION_FAILED, {
        details: [{ field: 'quantity', constraints: ['max'] }],
      });
    }
  }
}
