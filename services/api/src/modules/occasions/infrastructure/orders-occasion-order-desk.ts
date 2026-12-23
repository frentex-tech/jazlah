import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import {
  CreateOrderUseCase,
  SetOrderCashPartUseCase,
  TransitionOrderUseCase,
  type NewOrder,
  type NewOrderLine,
  type OrderAddressSnapshot,
} from '@modules/orders';
import { CancelOrderUseCase } from '@modules/refunds';
import { SchedulingService } from '@modules/scheduling';
import { PlatformVendorIdentity, VendorDirectory } from '@modules/vendors';
import { countOccasionCarcasses } from '../domain/count-occasion-carcasses';
import type { OccasionOrderCancel } from '../domain/occasion-order-cancel.type';
import type { OccasionRequest } from '../domain/occasion-request.type';
import type { OccasionRequestLine } from '../domain/occasion-request-line.type';
import {
  OCCASION_CUSTOMERS,
  type OccasionCustomers,
} from '../domain/ports/occasion-customers.port';
import type { OccasionOrderDesk } from '../domain/ports/occasion-order-desk.port';

/**
 * `OccasionOrderDesk` on the orders module's exports (`CreateOrderUseCase`,
 * `SetOrderCashPartUseCase`, `TransitionOrderUseCase`) and the refunds module's
 * `CancelOrderUseCase`; the snapshots from the vendors, scheduling and users modules as
 * checkout takes them.
 *
 * ASSUMPTION: the request's address snapshot holds one line of text, so it goes to the
 * order's `street` and the other address parts are null; a customer with no profile name
 * is named by the request's host name.
 */
@Injectable()
export class OrdersOccasionOrderDesk implements OccasionOrderDesk {
  constructor(
    private readonly createOrder: CreateOrderUseCase,
    private readonly cashPart: SetOrderCashPartUseCase,
    private readonly transition: TransitionOrderUseCase,
    private readonly cancelOrder: CancelOrderUseCase,
    private readonly platform: PlatformVendorIdentity,
    private readonly vendors: VendorDirectory,
    private readonly scheduling: SchedulingService,
    @Inject(OCCASION_CUSTOMERS)
    private readonly customers: Pick<OccasionCustomers, 'contactsOf'>,
  ) {}

  async place(
    request: OccasionRequest,
    method: 'mada' | 'card',
  ): Promise<string> {
    const vendorId = await this.platform.platformVendorId();
    const [store, commission, contacts] = await Promise.all([
      vendorId === null ? null : this.vendors.storeOf(vendorId),
      vendorId === null ? null : this.vendors.commissionBasisPointsOf(vendorId),
      this.customers.contactsOf([request.userId]),
    ]);
    if (vendorId === null || store === null || commission === null)
      throw new AppError(ErrorCode.SERVICE_UNAVAILABLE, {
        cause: new Error('No platform vendor to sell the occasion order'),
      });
    const contact = contacts.get(request.userId);
    const pickup =
      request.fulfilment === 'pickup'
        ? (await this.scheduling.pickupTerms(vendorId)).point
        : null;
    const order = await this.createOrder.execute({
      userId: request.userId,
      customer: {
        name: contact?.name ?? request.hostName,
        phone: contact?.phone ?? '',
      },
      vendorId,
      vendor: {
        name: store.name,
        phone: store.contactPhone,
        location: store.location,
        city: store.city,
        logoUrl: store.logoUrl,
      },
      commissionBasisPoints: commission,
      orderType: 'occasion',
      lines: request.lines.map(toOrderLine),
      fulfilment: request.fulfilment,
      fulfilmentDate: request.eventDate,
      window: request.window,
      savedAddressId: request.savedAddressId,
      address: toAddress(request),
      pickupPoint: pickup,
      deliveryFee: request.delivery,
      serviceFee: request.services,
      discount: Money.zero(),
      pointsDiscount: Money.zero(),
      couponCode: null,
      paymentMethod: method,
      notes: request.notes,
      carcasses: countOccasionCarcasses(request.lines),
      occasionRequestId: request.id,
      paymentWindow: 'none',
    } satisfies NewOrder);
    return order.id;
  }

  async setCashPart(orderId: string, amount: Money): Promise<void> {
    await this.cashPart.execute(orderId, amount);
  }

  async cancelForCustomer(cancel: OccasionOrderCancel): Promise<void> {
    await this.cancelOrder.execute({
      orderId: cancel.orderId,
      actor: { type: 'customer', id: cancel.userId },
      note: cancel.note,
      refundTo: cancel.refundTo,
      amount: null,
      idempotencyKey: cancel.idempotencyKey,
    });
  }

  async cancelUnpaid(orderId: string): Promise<void> {
    await this.transition.execute(orderId, 'cancelled', {
      type: 'system',
      id: null,
    });
  }
}

/**
 * One order item per request line (contract §6.6), the way #126 makes a cooked cart line:
 * the unit price is the quoted price plus the cook extra per animal, and the dish is
 * `cookDishId` with its name in the snapshot (`cook`).
 */
function toOrderLine(line: OccasionRequestLine): NewOrderLine {
  const { names } = line;
  return {
    productId: line.productId,
    sizeId: line.sizeId,
    quantity: line.quantity,
    unitPrice: line.unit.add(line.cookExtraPerUnit),
    packaging: line.packaging,
    notes: null,
    cookDishId: line.cookDishId,
    imageUrl: names.imageUrl,
    names: {
      name: names.name,
      size: names.size,
      cutting: names.cutting,
      exclusions: names.exclusions,
      cook: names.cookDish,
    },
  };
}

function toAddress(request: OccasionRequest): OrderAddressSnapshot | null {
  const { address } = request;
  if (address === null) return null;
  return {
    label: address.label,
    location: { latitude: address.latitude, longitude: address.longitude },
    city: address.city,
    district: address.district,
    street: address.text,
    building: null,
    shortNationalAddress: null,
    driverInstructions: request.locationNote,
  };
}
