import 'package:jazla_api/jazla_api.dart';

import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/features/addresses/domain/address.dart';
import 'package:jazlah/features/adha/domain/adha.dart';
import 'package:jazlah/features/cart/data/api_cart_repository.dart';
import 'package:jazlah/features/checkout/data/order_repository.dart';
import 'package:jazlah/features/checkout/domain/fulfilment.dart';
import 'package:jazlah/features/checkout/domain/order.dart';
import 'package:jazlah/features/cooking/domain/cooking.dart';
import 'package:jazlah/features/orders/data/cancellation_repository.dart';
import 'package:jazlah/features/orders/data/orders_repository.dart';
import 'package:jazlah/features/payment/domain/payment_method.dart';
import 'package:jazlah/features/tracking/domain/order_tracking.dart';

/// Orders on the API: placing (ORD-API-1, `POST /v1/customer/orders` with `Idempotency-Key`) and the customer's
/// list and detail (ORD-API-3, `GET /v1/customer/orders`, `GET /v1/customer/orders/{id}`), and cancelling
/// (CAN-API-1, `GET …/cancellation-quote`, `POST …/cancel`).
class ApiOrderRepository implements OrderRepository, OrdersRepository, CancellationRepository {
  ApiOrderRepository(this._api);

  final JazlaApi _api;

  Future<T> _call<T>(Future<T> Function() f) async {
    try {
      return await f();
    } catch (e) {
      throw ApiError.from(e);
    }
  }

  @override
  Future<PlacedOrder> place({
    required String idempotencyKey,
    required String paymentMethod,
    int walletAmount = 0,
    int pointsToRedeem = 0,
  }) => _call(() async {
    final res = (await _api.getCustomerCheckoutApi().customerPlaceOrder(
      idempotencyKey: idempotencyKey,
      placeOrderDto: PlaceOrderDto(
        paymentMethod: paymentMethodFrom(paymentMethod),
        // With wallet only the whole total is taken: the part is left out.
        walletAmountHalalas: walletAmount > 0 && paymentMethod != PaymentMethodCode.wallet ? walletAmount : null,
        pointsToRedeem: pointsToRedeem > 0 ? pointsToRedeem : null,
      ),
    )).data!;
    return placedFrom(res);
  });

  @override
  Future<List<Order>> list({OrderScope? scope}) => _call(() async {
    // shortcut: every page is read up front (a customer has few orders); page on scroll in the orders tab if
    // lists grow long, ORD-MOB-2 #85.
    final orders = <Order>[];
    String? cursor;
    // A repeated cursor or more than 10 pages stops the loop, so a bad server answer can't page forever.
    for (var page = 0; page < 10; page++) {
      final res = (await _api.getCustomerOrdersApi().customerListOrders(scope: scope?.name, cursor: cursor)).data!;
      orders.addAll(res.items.map(orderFromSummary));
      if (res.nextCursor == null || res.nextCursor == cursor) break;
      cursor = res.nextCursor;
    }
    return orders;
  });

  @override
  Future<OrderDetail> detail(String id) => _call(() async {
    final o = (await _api.getCustomerOrdersApi().customerGetOrder(id: id)).data!;
    return OrderDetail(
      order: orderFrom(o),
      history: [for (final h in o.history) OrderStatusChange(h.to.value, h.at.toUtc())],
      paymentStatus: o.payment.status?.value,
      cancelReason: o.cancelReason,
      freshness: _freshnessFrom(o.freshness),
      canCancel: o.canCancel,
      canComplain: o.canComplain,
      tracking: o.courier == null ? null : OrderTracking(courierName: o.courier!.name, courierPhone: o.courier!.phone),
      cookingJob: _cookingJobFrom(o.cookingJob),
      adha: o.adha == null
          ? null
          : AdhaOrderInfo(
              slotId: o.adha!.slotId,
              slotStart: o.adha!.slotStart,
              slotEnd: o.adha!.slotEnd,
              cancelUntil: o.adha!.cancelUntil.toUtc(),
            ),
    );
  });

  @override
  Future<CancelQuote> quote(String orderId) => _call(() async {
    final q = (await _api.getCustomerOrdersApi().customerGetCancellationQuote(id: orderId)).data!;
    return CancelQuote(
      items: q.itemsHalalas,
      delivery: q.deliveryFeeHalalas,
      fee: q.cancellationFeeHalalas,
      refund: q.refundHalalas,
      originalAllowed: q.originalAllowed,
      cardLast4: q.cardLast4,
    );
  });

  @override
  Future<void> cancel(
    String orderId, {
    required CancelReason reason,
    required RefundDestination to,
    String? note,
    String? idempotencyKey,
  }) => _call(
    () => _api.getCustomerOrdersApi().customerCancelOrder(
      id: orderId,
      idempotencyKey: idempotencyKey ?? newIdempotencyKey(),
      cancelOrderDto: CancelOrderDto(
        reason: CancelOrderDtoReasonEnum.values.firstWhere(
          (r) => r.value == reason.code,
          orElse: () => CancelOrderDtoReasonEnum.other,
        ),
        refundTo: to == RefundDestination.original
            ? CancelOrderDtoRefundToEnum.card
            : CancelOrderDtoRefundToEnum.wallet,
        note: note == null || note.isEmpty ? null : note,
      ),
    ),
  );
}

/// The customer's cooking steps; `job` (the admin/store view) is ignored. A stage this build doesn't know drops the
/// timeline rather than showing a wrong step.
CookingJob? _cookingJobFrom(OrderCookingJobResponseDto? c) {
  final stage = cookingStageFrom(c?.stage.value);
  if (c == null || stage == null) return null;
  return CookingJob(
    stage: stage,
    stages: [
      for (final s in c.stages)
        if (cookingStageFrom(s.stage.value) case final st?) CookingStep(st, s.at?.toUtc()),
    ],
    kitchenName: c.kitchenName == null ? null : text(c.kitchenName!),
    dueAt: c.dueAt.toUtc(),
  );
}

FreshnessRecord? _freshnessFrom(FreshnessResponseDto? proof) {
  if (proof == null) return null;
  return FreshnessRecord(
    slaughteredAt: proof.slaughteredAt.toUtc(),
    vetName: proof.vetName,
    vetStampUrl: proof.vetStampUrl == null ? null : Uri.tryParse(proof.vetStampUrl!),
    media: [
      for (final item in proof.media)
        if (Uri.tryParse(item.url) case final uri? when safeTrackingUrl(uri))
          FreshnessAsset(url: uri, isVideo: item.contentType?.startsWith('video/') ?? false),
    ],
  );
}

PaymentMethod paymentMethodFrom(String method) =>
    PaymentMethod.values.firstWhere((m) => m.value == method, orElse: () => PaymentMethod.unknownDefaultOpenApi);

/// `{order, payment}`: the next action is the payment's `nextAction` (null for COD and wallet only).
PlacedOrder placedFrom(OrderWithPaymentResponseDto d) =>
    PlacedOrder(order: orderFrom(d.order), nextAction: paymentActionFrom(d.payment));

/// A payment's next action (the hosted page); null without a payment or a next action.
PaymentAction? paymentActionFrom(PaymentResponseDto? p) {
  final next = p?.nextAction;
  if (p == null || next == null) return null;
  return PaymentAction(
    paymentId: p.id,
    method: p.method.value,
    amount: p.amountHalalas,
    type: next.type.value,
    redirectUrl: next.redirectUrl,
    returnUrl: next.returnUrl,
  );
}

/// `OrderResponseDto` as the app's [Order].
Order orderFrom(OrderResponseDto o) {
  final pickup = pickupFrom(o.pickupPoint);
  final window = o.window ?? o.pickupPoint?.hours;
  final a = o.address;
  return Order(
    id: o.id,
    number: o.number,
    status: o.status.value,
    vendorId: o.vendor.id,
    vendorName: text(o.vendor.name),
    vendorPhone: o.vendor.phone,
    vendorPoint: point(o.vendor.location),
    fulfilment: fulfilmentFrom(o.fulfilment),
    addressSnapshot: a == null
        ? null
        : Address(
            id: '',
            label: a.label,
            point: point(a.location)!,
            isDefault: false,
            city: a.city,
            district: a.district,
            street: a.street,
            building: a.building,
            driverInstructions: a.driverInstructions,
          ),
    pickupSnapshot: pickup,
    deliveryDate: o.fulfilmentDate,
    window: window == null ? null : TimeWindow(window.start, window.end),
    subtotal: o.subtotalHalalas,
    discount: o.discountHalalas,
    pointsDiscount: o.pointsDiscountHalalas,
    deliveryFee: o.deliveryFeeHalalas,
    serviceFee: o.serviceFeeHalalas,
    total: o.totalHalalas,
    vatAmount: o.vatHalalas,
    occasionRequestId: o.occasionRequestId,
    reservedAnimalId: o.reservedAnimalId,
    deposit: (o.depositHalalas ?? 0).toInt(),
    visitFeeCredit: (o.visitFeeCreditHalalas ?? 0).toInt(),
    paid: o.paidHalalas,
    cashToCollect: o.cashToCollectHalalas,
    paymentMethod: o.paymentMethod.value,
    couponCode: o.couponCode,
    notes: o.notes,
    walletAmount: o.payment.walletHalalas,
    cardLast4: o.payment.cardLast4,
    expiresAt: o.expiresAt?.toUtc(),
    createdAt: o.createdAt.toUtc(),
    items: [
      for (final i in o.items)
        OrderItem(
          productId: i.productId,
          sizeId: i.size.id,
          name: text(i.name),
          sizeGrams: i.size.approxWeightGrams,
          cutId: i.cutting?.id,
          cutName: i.cutting == null ? null : text(i.cutting!.name),
          packagingId: i.packaging?.value,
          exclusionIds: [for (final e in i.exclusions) e.id],
          notes: i.notes ?? '',
          quantity: i.quantity,
          unitPrice: i.unitPriceHalalas,
          lineTotal: i.totalHalalas,
          image: i.imageUrl,
          cook: i.cook == null ? null : text(i.cook!.name),
        ),
    ],
  );
}

/// A list row (`OrderSummaryResponseDto`): its picture and up to three item names, not the lines; the money
/// parts and window are not in a summary, so they stay empty here.
// shortcut: the card shows no «4:00 م» until a summary carries the window, an ask for ORD-API-3 #83 (not-built-yet.md).
Order orderFromSummary(OrderSummaryResponseDto o) => Order(
  id: o.id,
  number: o.number,
  status: o.status.value,
  vendorId: o.vendor.id,
  vendorName: text(o.vendor.name),
  vendorPhone: o.vendor.phone,
  vendorPoint: point(o.vendor.location),
  fulfilment: fulfilmentFrom(o.fulfilment),
  deliveryDate: o.fulfilmentDate,
  subtotal: 0,
  discount: 0,
  deliveryFee: 0,
  total: o.totalHalalas,
  vatAmount: 0,
  paymentMethod: o.paymentMethod.value,
  createdAt: o.createdAt.toUtc(),
  items: const [],
  imageUrl: o.imageUrl,
  itemNames: [for (final n in o.itemNames ?? const <LocalizedTextResponseDto>[]) text(n)],
  itemCount: o.itemCount,
);

/// The order and its latest payment as `GET /v1/customer/orders/{id}` answers them.
OrderPayment orderPaymentFrom(OrderResponseDto o) => OrderPayment(
  order: orderFrom(o),
  paymentId: o.payment.paymentId,
  paymentStatus: o.payment.status?.value,
  walletRestored: o.payment.walletRestoredHalalas,
);
