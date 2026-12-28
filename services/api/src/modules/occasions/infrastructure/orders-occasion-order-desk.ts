import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import {
  CreateOrderUseCase,
  SetOrderCashPartUseCase,
  TransitionOrderUseCase,
  type NewOrder,
} from '@modules/orders';
import { CancelOrderUseCase } from '@modules/refunds';
import { SchedulingService } from '@modules/scheduling';
import { PlatformVendorIdentity, VendorDirectory } from '@modules/vendors';
import { occasionPrepaid } from '../domain/occasion-prepaid';
import { countOccasionCarcasses } from '../domain/count-occasion-carcasses';
import type { OccasionLinkedAnimal } from '../domain/occasion-linked-animal.type';
import type { OccasionOrderCancel } from '../domain/occasion-order-cancel.type';
import type { OccasionRequest } from '../domain/occasion-request.type';
import {
  OCCASION_CUSTOMERS,
  type OccasionCustomers,
} from '../domain/ports/occasion-customers.port';
import type { OccasionOrderDesk } from '../domain/ports/occasion-order-desk.port';
import { toOccasionOrderAddress } from './to-occasion-order-address';
import { toOccasionOrderLine } from './to-occasion-order-line';

/**
 * `OccasionOrderDesk` on the orders module's exports (`CreateOrderUseCase`,
 * `SetOrderCashPartUseCase`, `TransitionOrderUseCase`) and the refunds module's
 * `CancelOrderUseCase`; the snapshots from the vendors, scheduling and users modules as
 * checkout takes them. The order placed must total the quote less a linked animal's
 * deposit and credit (INTERNAL_ERROR otherwise,
 * rolling the payment back): the request and its order never disagree on the price.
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
    animal: OccasionLinkedAnimal | null,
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
      lines: request.lines.map(toOccasionOrderLine),
      fulfilment: request.fulfilment,
      fulfilmentDate: request.eventDate,
      // A pickup order stores no window (orders_fulfilment_check), as an Adha one; read it with orderWindowOf.
      window: request.fulfilment === 'delivery' ? request.window : null,
      savedAddressId: request.savedAddressId,
      address: toOccasionOrderAddress(request),
      pickupPoint: pickup,
      deliveryFee: request.delivery,
      serviceFee: request.services,
      discount: Money.zero(),
      pointsDiscount: Money.zero(),
      couponCode: null,
      paymentMethod: method,
      notes: request.notes,
      carcasses: countOccasionCarcasses(request.lines),
      adhaSlotId: null,
      occasionRequestId: request.id,
      paymentWindow: 'none',
      // A linked animal's deposit and credit are netted once by the order (animals.md §4.4, D4).
      reservedAnimalId: animal?.id ?? null,
      deposit: animal?.deposit ?? Money.zero(),
      visitFeeCredit: animal?.visitFeeCredit ?? Money.zero(),
    } satisfies NewOrder);
    const prepaid = occasionPrepaid(animal);
    if (
      request.quoted === null ||
      order.total.halalas !== request.quoted.subtract(prepaid).halalas
    )
      throw new AppError(ErrorCode.INTERNAL_ERROR, {
        cause: new Error(
          `Occasion order ${order.id} totals ${order.total.halalas}, not the quote less its animal's prepaid amount`,
        ),
      });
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
