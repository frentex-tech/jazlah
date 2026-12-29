import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart' show DateFormat;
import 'package:jazlah/app/providers.dart';
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/core/geo/geo_point.dart';
import 'package:jazlah/core/time/time_range.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/cart/presentation/cart_screen.dart';
import 'package:jazlah/features/catalog/presentation/catalog_widgets.dart';
import 'package:jazlah/features/checkout/domain/fulfilment.dart';
import 'package:jazlah/features/checkout/domain/order.dart';
import 'package:jazlah/features/checkout/presentation/checkout_widgets.dart';
import 'package:jazlah/features/checkout/presentation/review_screen.dart';
import 'package:jazlah/features/orders/presentation/order_widgets.dart';
import 'package:jazlah/features/orders/presentation/orders_providers.dart';
import 'package:jazlah/features/payment/domain/payment_method.dart';
import 'package:jazlah/features/payment/presentation/payment_widgets.dart';
import 'package:jazlah/features/product/domain/product.dart';
import 'package:jazlah/features/ratings/presentation/rating_sheet.dart';
import 'package:jazlah/features/ratings/presentation/ratings_providers.dart';
import 'package:jazlah/features/stories/presentation/stories_providers.dart';
import 'package:jazlah/features/support/presentation/support.dart';
import 'package:jazlah/features/support/presentation/support_screen.dart';
import 'package:jazlah/features/tracking/presentation/tracking_cards.dart';
import 'package:jazlah/l10n/app_localizations.dart';

/// «تفاصيل الطلب» (Figma 135-64189 before shipping, 135-64272 loading, 135-64339 error, 135-64401 another
/// account's order). Nullable customer-safe tracking and freshness cards stay hidden
/// until their customer contract is available (#98/#108); status history is live.
/// Live: `order.updated` hints refresh it at once (a reconnect's null hint too); the
/// bounded [pollEvery] re-read runs only as the fallback while live delivery does not.
class OrderDetailScreen extends ConsumerStatefulWidget {
  const OrderDetailScreen({required this.id, super.key});

  final String id;

  /// The polling fallback while no socket is connected.
  static const pollEvery = Duration(seconds: 30);

  @override
  ConsumerState<OrderDetailScreen> createState() => _OrderDetailScreenState();
}

class _OrderDetailScreenState extends ConsumerState<OrderDetailScreen> {
  StreamSubscription<String?>? _events;
  Timer? _poll;
  late final AppLifecycleListener _life;

  void _refresh() => ref.invalidate(orderDetailProvider(widget.id));

  /// The rating sheet opened by itself once on this visit (RAT-MOB-1), until it was closed twice for the order.
  bool _prompted = false;

  Future<void> _rate(Order o) =>
      showRatingSheet(context, ref, orderId: widget.id, delivery: o.fulfilment == Fulfilment.delivery);

  /// Set once the order turned out not to be readable: no more polling.
  bool _gone = false;

  /// Live delivery carries the changes; the bounded poll runs only as the fallback
  /// while it does not, never stacked on the events.
  void _startPolling() {
    _poll?.cancel();
    if (_gone) return;
    _poll = Timer.periodic(OrderDetailScreen.pollEvery, (_) {
      if (!(ref.read(orderRealtimeProvider)?.live ?? false)) _refresh();
    });
  }

  void _listenToEvents() {
    unawaited(_events?.cancel());
    _events = ref.read(orderRealtimeProvider)?.orderUpdated().where((id) => id == null || id == widget.id).listen((_) {
      _refresh();
    });
  }

  @override
  void initState() {
    super.initState();
    // This order's changes, and the null hint of every (re)connect: re-read either way.
    _listenToEvents();
    _startPolling();
    _life = AppLifecycleListener(
      onResume: () {
        _refresh();
        _startPolling();
      },
      onPause: () => _poll?.cancel(),
    );
  }

  @override
  void dispose() {
    unawaited(_events?.cancel());
    _poll?.cancel();
    _life.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    ref.listen(orderRealtimeProvider, (_, _) => _listenToEvents());
    final l10n = AppLocalizations.of(context);
    final detail = ref.watch(orderDetailProvider(widget.id));
    // Not this customer's order (or gone): nothing will change, so stop asking.
    ref.listen(orderDetailProvider(widget.id), (_, next) {
      final code = next.hasError ? ApiError.from(next.error!).code : null;
      if (code == 'NOT_FOUND' || code == 'FORBIDDEN') {
        _gone = true;
        _poll?.cancel();
      }
    });
    final d = detail.value;

    final Widget body;
    if (detail.hasError && d == null) {
      final code = ApiError.from(detail.error!).code;
      body = Center(
        child: code == 'NOT_FOUND' || code == 'FORBIDDEN'
            ? JEmptyState(
                kind: JEmptyStateKind.denied,
                title: l10n.orderDeniedTitle,
                body: l10n.orderDeniedBody,
                actionLabel: l10n.back,
                onAction: () => popOrHome(context),
              )
            : CatalogErrorPanel(
                error: detail.error!,
                title: l10n.orderErrorTitle,
                body: l10n.ordersErrorBody,
                onRetry: _refresh,
              ),
      );
    } else if (d == null) {
      body = ListView(
        padding: const EdgeInsets.all(JSpace.s16),
        children: [
          for (var i = 0; i < 3; i++) ...[
            const JSkeletonRow(), // draws its own card
            const SizedBox(height: JSpace.s12),
          ],
        ],
      );
    } else {
      body = _Body(detail: d);
    }

    final pay = d?.order.status == OrderStatus.pendingPayment;
    // «قيّم طلبك» once the order was received and while it has no rating, behind `ratings`.
    final unrated =
        d != null &&
        (d.order.status == OrderStatus.delivered || d.order.status == OrderStatus.collected) &&
        ref.watch(featureOnProvider(Feature.ratings)) &&
        switch (ref.watch(orderRatingProvider(widget.id))) {
          AsyncData(value: null) => true,
          _ => false,
        };
    if (unrated && !_prompted && ratingDismissals(ref.read(prefsProvider), widget.id) < maxRatingDismissals) {
      _prompted = true;
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) unawaited(_rate(d.order));
      });
    }
    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: Column(
          children: [
            JAppHeader.page(title: l10n.orderDetailTitle, cartLabel: l10n.cart, onBack: () => popOrHome(context)),
            Expanded(child: body),
            // «إلغاء الطلب» while `canCancel` (Figma 135-64189), «تواصل مع الدعم» in its place once preparing has
            // started (FR-CAN-02), behind the `cancellation` flag; «الإبلاغ عن مشكلة» while `canComplain`, behind
            // `complaints`. With both flags off the order page is build 4's.
            if (pay)
              _Footer(
                child: JButton(
                  label: l10n.orderPayNow,
                  expand: true,
                  // An occasion order is paid on its request (…/occasions/:id/pay): the order's payments refuse it.
                  onPressed: () => context.push(switch (d?.order.occasionRequestId) {
                    final r? => Routes.occasion(Uri.encodeComponent(r)),
                    null => Routes.payment(widget.id),
                  }),
                ),
              )
            else if (d != null)
              if ([
                    if (unrated)
                      JButton(label: l10n.ratingRateOrder, expand: true, onPressed: () => unawaited(_rate(d.order))),
                    // An occasion order is cancelled on its request (one place, its refund amount shown there).
                    if (d.order.occasionRequestId != null && d.canCancel)
                      JButton(
                        label: l10n.orderCancel,
                        variant: JButtonVariant.secondary,
                        expand: true,
                        onPressed: () => context.push(Routes.occasion(Uri.encodeComponent(d.order.occasionRequestId!))),
                      )
                    else if (d.order.occasionRequestId == null && ref.watch(featureOnProvider(Feature.cancellation)))
                      if (d.canCancel)
                        JButton(
                          label: l10n.orderCancel,
                          variant: JButtonVariant.secondary,
                          expand: true,
                          onPressed: () => context.push(Routes.cancelOrder(widget.id)),
                        )
                      else if (_supportStatuses.contains(d.order.status))
                        JButton(
                          label: l10n.orderContactSupport,
                          variant: JButtonVariant.secondary,
                          expand: true,
                          onPressed: () => openSupport(context, ref, orderNumber: d.order.number),
                        ),
                    if (d.canComplain && ref.watch(featureOnProvider(Feature.complaints)))
                      JButton(
                        label: l10n.orderReportProblem,
                        variant: JButtonVariant.ghost,
                        expand: true,
                        onPressed: () => context.push(Routes.newComplaint(widget.id)),
                      ),
                    if (_storyStatuses.contains(d.order.status) &&
                        ref.watch(featureOnProvider(Feature.vendorStories)) &&
                        ref.watch(postedStoryOrdersProvider).value?.contains(widget.id) == false)
                      JButton(
                        label: l10n.orderShareStory,
                        variant: JButtonVariant.secondary,
                        expand: true,
                        onPressed: () => context.push(Routes.postStory(widget.id)),
                      ),
                  ]
                  case final actions when actions.isNotEmpty)
                _Footer(
                  // Three don't fit one row on a 360dp phone, nor two of them a half row: one per row.
                  child: actions.length > 2
                      ? Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          spacing: JSpace.s12,
                          children: actions,
                        )
                      : _row(actions),
                ),
          ],
        ),
      ),
    );
  }
}

Widget _row(Iterable<Widget> buttons) => Row(
  children: [
    for (final (i, b) in buttons.indexed) ...[
      if (i > 0) const SizedBox(width: JSpace.s12),
      Expanded(child: b),
    ],
  ],
);

/// A received order can have one story.
const Set<String> _storyStatuses = {OrderStatus.delivered, OrderStatus.collected};

/// After preparing started and before the order is done: cancelling goes through customer service.
const Set<String> _supportStatuses = {
  OrderStatus.preparing,
  OrderStatus.ready,
  OrderStatus.pickedUp,
  OrderStatus.outForDelivery,
};

class _Footer extends StatelessWidget {
  const _Footer({required this.child});

  final Widget child;

  @override
  Widget build(BuildContext context) => Padding(
    padding: EdgeInsets.fromLTRB(JSpace.s16, 0, JSpace.s16, JSpace.s16 + MediaQuery.viewPaddingOf(context).bottom),
    child: child,
  );
}

class _Body extends ConsumerWidget {
  const _Body({required this.detail});

  final OrderDetail detail;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final lang = context.lang;
    final o = detail.order;
    final delivery = o.fulfilment == Fulfilment.delivery;
    final window = o.window == null ? null : windowText(l10n, o.window!);
    final day = calendarDate(o.deliveryDate);
    final dayLabel = o.deliveryDate == riyadhToday(ref.watch(ordersClockProvider)())
        ? l10n.ordersToday
        : '${DateFormat('EEEE', lang).format(day)} ${day.day} ${DateFormat('MMMM', lang).format(day)}';
    final place = delivery
        ? (o.addressSnapshot == null ? '' : addressPlace(context, o.addressSnapshot!))
        : o.pickupSnapshot?.name.of(lang) ?? '';
    final timeline = orderTimeline(l10n, detail);

    Widget section(String title, List<Widget> children, {double gap = JSpace.s8}) => CartCard(
      gap: gap,
      padding: JSpace.s16,
      children: [
        Text(title, style: JText.h3),
        ...children,
      ],
    );
    final children = <Widget>[
      CartCard(
        gap: JSpace.s8,
        padding: JSpace.s16,
        children: [
          Row(
            children: [
              Expanded(child: Text(l10n.ordersNumber(o.number), style: JText.h3)),
              orderStatusBadge(l10n, o.status),
            ],
          ),
          Text(
            delivery
                ? (window == null
                      ? l10n.orderLineDeliveryDay(o.vendorName.of(lang), dayLabel, place)
                      : l10n.orderLineDelivery(o.vendorName.of(lang), dayLabel, window, place))
                : (window == null
                      ? l10n.orderLinePickupDay(o.vendorName.of(lang), dayLabel, place)
                      : l10n.orderLinePickup(o.vendorName.of(lang), dayLabel, window, place)),
            style: JText.bodyM.copyWith(color: JColors.ink2),
          ),
          // An Adha order shows its cancel deadline while it can still be cancelled (adha.md §4.6).
          if (detail.adha case final adha? when detail.canCancel)
            Text(
              l10n.adhaCancelUntil(orderTimestamp(l10n, adha.cancelUntil)),
              style: JText.bodyM.copyWith(color: JColors.ink2),
            ),
        ],
      ),
      TrackingCard(detail: detail),
      FreshnessCard(record: detail.freshness),
      if (detail.cancelReason case final reason? when o.status == OrderStatus.cancelled)
        section(l10n.statusCancelled, [Text(reason, style: JText.bodyM)]),
      if (timeline != null)
        JStatusTimeline(
          title: l10n.orderStatusTitle,
          steps: timeline.$1,
          stage: timeline.$2,
          completeLast: o.status == OrderStatus.delivered || o.status == OrderStatus.collected,
        ),
      if (detail.cookingJob?.kitchenName case final kitchen? when timeline != null)
        Text(l10n.cookKitchen(kitchen.of(lang)), style: JText.bodyM.copyWith(color: JColors.ink2)),
      if (!delivery && o.pickupSnapshot != null)
        section(l10n.checkoutPickupPlace, [
          Text(o.pickupSnapshot!.name.of(lang), style: JText.labelM),
          if (o.pickupSnapshot!.address case final address?)
            Text(address.of(lang), style: JText.bodyM.copyWith(color: JColors.ink2)),
          if (o.pickupSnapshot!.opensAt != null && o.pickupSnapshot!.closesAt != null)
            Text(
              l10n.checkoutPickupHours(timeRange(l10n, o.pickupSnapshot!.opensAt!, o.pickupSnapshot!.closesAt!)),
              style: JText.bodyM.copyWith(color: JColors.ink2),
            ),
          // The store's phone and point from the contract (`pickupPoint.phone`, `vendor { phone, location }`).
          if (o.pickupSnapshot!.phone ?? o.vendorPhone case final phone?)
            JButton(
              label: l10n.checkoutCallStore,
              variant: JButtonVariant.secondary,
              expand: true,
              onPressed: () => ref.read(urlLauncherProvider)(Uri(scheme: 'tel', path: phone)),
            ),
          if (o.pickupSnapshot!.point ?? o.vendorPoint case final point?)
            JButton(
              label: l10n.checkoutDirections,
              variant: JButtonVariant.secondary,
              expand: true,
              onPressed: () => openDirections(context, ref, point),
            ),
        ]),

      // The delivery point of THIS order (its saved address), not the customer's current
      // selection: the courier/preview uses the snapshot exactly as it was ordered.
      if (delivery && o.addressSnapshot != null)
        section(l10n.orderDeliveryAddress, [
          Text(o.addressSnapshot!.label, style: JText.labelM),
          if (addressPlace(context, o.addressSnapshot!).isNotEmpty)
            Text(addressPlace(context, o.addressSnapshot!), style: JText.bodyM.copyWith(color: JColors.ink2)),
          if (o.addressSnapshot!.building case final building? when building.isNotEmpty)
            Text(building, style: JText.bodyM.copyWith(color: JColors.ink2)),
          if (o.addressSnapshot!.driverInstructions case final notes? when notes.isNotEmpty)
            Text(l10n.orderDriverNotes(notes), style: JText.bodyM.copyWith(color: JColors.ink2)),
          JButton(
            label: l10n.checkoutDirections,
            variant: JButtonVariant.secondary,
            expand: true,
            onPressed: () => openDirections(context, ref, o.addressSnapshot!.point),
          ),
        ]),
      section(l10n.orderItems, [
        for (final i in o.items)
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('${i.name.of(lang)} × ${i.quantity}', style: JText.labelM),
                    if ([if (i.sizeGrams != null) formatWeight(l10n, i.sizeGrams!), ?i.cutName?.of(lang)]
                        case final options when options.isNotEmpty)
                      Text(options.join(' · '), style: JText.bodyM.copyWith(color: JColors.ink2)),
                    if (i.cook case final dish?)
                      Text(l10n.cookLine(dish.of(lang)), style: JText.bodyM.copyWith(color: JColors.ink2)),
                    if (i.notes.isNotEmpty)
                      Text(l10n.orderNotes(i.notes), style: JText.bodyM.copyWith(color: JColors.ink2)),
                  ],
                ),
              ),
              Text(l10n.productPrice(formatHalalas(i.lineTotal)), style: JText.bodyM),
            ],
          ),
      ]),
      CartTotals.values(
        subtotal: o.subtotal,
        discount: o.discount,
        couponCode: o.couponCode,
        pointsDiscount: o.pointsDiscount,
        deliveryFee: delivery ? o.deliveryFee : null,
        serviceFee: o.serviceFee,
        deposit: o.deposit,
        visitFeeCredit: o.visitFeeCredit,
        vat: o.vatAmount,
        total: o.total,
      ),
      section(l10n.orderPayment, [
        Text(
          [
            paymentMethodLabel(l10n, PaymentMethodOption(method: o.paymentMethod, cardLast4: o.cardLast4), short: true),
            switch (o.status) {
              // An occasion order is paid in parts (deposit, then the balance online or in cash).
              _ when o.occasionRequestId != null => l10n.orderPaidSoFar(formatHalalas(o.paid)),
              OrderStatus.pendingPayment => l10n.orderAwaitingPayment,
              _ when o.paymentMethod == PaymentMethodCode.cod => null, // the method says it
              OrderStatus.cancelled => null,
              _ => l10n.orderPaid,
            },
          ].whereType<String>().join(' · '),
          style: JText.bodyM,
        ),
        if (o.walletAmount > 0)
          Text(l10n.payWalletPart(formatHalalas(o.walletAmount)), style: JText.bodyM.copyWith(color: JColors.ink2)),
        if (o.occasionRequestId != null && o.cashToCollect > 0)
          Text(
            l10n.orderCashToCollect(formatHalalas(o.cashToCollect)),
            style: JText.bodyM.copyWith(color: JColors.ink2),
          ),
      ]),
    ];
    return ListView(
      padding: const EdgeInsets.all(JSpace.s16),
      children: [
        for (final (i, c) in children.indexed) ...[if (i > 0) const SizedBox(height: JSpace.s12), c],
        // «تواصل معنا» with the order number (NOT-MOB-1), only once the admin set a support number.
        if (ref.watch(supportContactProvider).value != null) ...[
          const SizedBox(height: JSpace.s12),
          JButton(
            label: l10n.orderNeedHelp,
            variant: JButtonVariant.ghost,
            expand: true,
            onPressed: () => openSupport(context, ref, orderNumber: o.number),
          ),
        ],
      ],
    );
  }
}

/// Opens Google Maps on [point] — the universal link opens the app, or the web when there
/// is none; a refused launch says so instead of doing nothing. The same button serves the
/// pickup point and the order's delivery address.
Future<void> openDirections(BuildContext context, WidgetRef ref, GeoPoint point) async {
  if (!await ref.read(urlLauncherProvider)(directionsUri(point))) {
    if (context.mounted) {
      showJToast(context, message: AppLocalizations.of(context).orderMapsFailed, kind: JToastKind.error);
    }
  }
}
