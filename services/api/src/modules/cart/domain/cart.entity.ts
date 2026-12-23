import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import type { LocalizedText } from '@common/i18n/localized-text.type';
import type { Money } from '@common/money/money';
import type { CartFulfilment } from './cart-fulfilment.type';
import { assertCartIsolation } from './assert-cart-isolation';
import { CART_LIMITS } from './cart-limits.constants';
import type { CartLine } from './cart-line.type';
import type { LineChoice } from './line-choice.type';
import type { LineDisplay } from './line-display.type';
import { lineOrderType } from './line-order-type';
import { orderTypesOf } from './order-types-of';

/**
 * A customer's cart (CRT-API-1, FR-CRT-01): lines of one store, each a choice with its
 * quantity and the unit price the customer accepted. The rules every write keeps:
 *
 * - **One kind of order** (KIT-API-1, kitchens contract D-2): a cooking line (`cooked`)
 *   and a non-cooking line never share a cart that is not Adha: COOKING_CART_ISOLATED
 *   (`assertCartIsolation`, one kind per cart: the first line's), checked before the store.
 *   With `replaceCart` a line of another kind empties the cart and its fulfilment first,
 *   same store or not. Adha isolation is the Adha track's (#131).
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
   * "without" items (in any order), note and cook dish are one line. The `cook:<dishId>`
   * part is there only when cooked, so the keys of lines without one never changed.
   */
  static configurationKey(choice: LineChoice): string {
    return JSON.stringify([
      choice.productId,
      choice.sizeId,
      choice.cuttingStyleId,
      choice.packaging,
      [...choice.exclusionItemIds].sort(),
      choice.notes,
      ...(choice.cookDishId === null ? [] : [`cook:${choice.cookDishId}`]),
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
    const cartTypes = orderTypesOf(this);
    const type = lineOrderType(
      item.display.productOrderType,
      item.choice.cookDishId,
    );
    if (cartTypes.some((other) => other !== type)) {
      if (!options.replaceCart) {
        assertCartIsolation(cartTypes[0] ?? null, type);
      } else {
        this.items = [];
        this.chosen = null;
      }
    }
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
   * accepts now, in the guest's order, at today's prices. The first line's store and
   * kind of order are the guest cart's; lines of another store or kind are left out. An
   * empty cart or one of that store and kind keeps its lines and the same choice sums its
   * quantity, capped at 99 (never refused); a cart of another store or kind is replaced,
   * its fulfilment dropped. Answers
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
    const first = lines[0];
    if (first === undefined) {
      return { replaced: false, leftOut: 0 };
    }
    const vendorId = first.vendorId;
    const typeOf = (line: (typeof lines)[number]) =>
      lineOrderType(line.display.productOrderType, line.choice.cookDishId);
    const type = typeOf(first);
    const ofStore = lines.filter(
      (line) => line.vendorId === vendorId && typeOf(line) === type,
    );
    const replaced =
      (this.storeId !== null && this.storeId !== vendorId) ||
      orderTypesOf(this).some((other) => other !== type);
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

  /**
   * Sets a line's quantity at today's price (accepting a changed price), and its cook
   * dish when `cookDishId` is given (undefined keeps it). NOT_FOUND for a line not in the
   * cart; COOKING_CART_ISOLATED when the new cook dish would mix cooking and non-cooking
   * lines. A cook dish that makes it the same choice as another line folds it into that
   * line (quantities summed, past 99 VALIDATION_FAILED).
   */
  changeQuantity(
    lineId: string,
    quantity: number,
    unitPrice: Money,
    display: LineDisplay,
    cookDishId?: string | null,
  ): void {
    const line = this.lineOf(lineId);
    Cart.assertQuantity(quantity);
    const choice =
      cookDishId === undefined ? line.choice : { ...line.choice, cookDishId };
    const others = this.items.filter((other) => other !== line);
    const othersTypes = orderTypesOf({ lines: others });
    const type = lineOrderType(display.productOrderType, choice.cookDishId);
    assertCartIsolation(othersTypes[0] ?? null, type);
    const key = Cart.configurationKey(choice);
    const same = others.find(
      (other) => Cart.configurationKey(other.choice) === key,
    );
    if (same !== undefined) {
      const total = same.quantity + quantity;
      Cart.assertQuantity(total);
      this.items = others.map((other) =>
        other === same
          ? { ...same, quantity: total, unitPrice, display }
          : other,
      );
      return;
    }
    this.items = this.items.map((other) =>
      other === line
        ? { ...line, choice, quantity, unitPrice, display }
        : other,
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
