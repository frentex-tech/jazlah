import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:jazlah/app/providers.dart';
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/errors/error_text.dart';
import 'package:jazlah/core/storage/prefs.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/cart/presentation/cart_providers.dart';
import 'package:jazlah/features/cart/presentation/cart_screen.dart';
import 'package:jazlah/features/catalog/presentation/catalog_widgets.dart';
import 'package:jazlah/features/checkout/data/order_repository.dart';
import 'package:jazlah/features/checkout/domain/fulfilment.dart';
import 'package:jazlah/features/checkout/domain/order.dart';
import 'package:jazlah/features/checkout/presentation/checkout_widgets.dart';
import 'package:jazlah/features/checkout/presentation/review_screen.dart';
import 'package:jazlah/features/payment/data/payment_gateway.dart';
import 'package:jazlah/features/payment/data/payment_repository.dart';
import 'package:jazlah/features/payment/domain/payment_method.dart';
import 'package:jazlah/features/payment/presentation/payment_providers.dart';
import 'package:jazlah/features/payment/presentation/payment_widgets.dart';
import 'package:jazlah/features/product/domain/product.dart';
import 'package:jazlah/l10n/app_localizations.dart';

enum _Phase { loading, processing, failed, ready }

/// The payment step of an unpaid order, drawn as «الدفع والمراجعة» (Figma 170-29134 processing, 170-29244
/// payment failed, 170-29357 no method): runs the gateway step for the next action, then follows the order's
/// status on the server until it is paid, failed or cancelled; the redirect is never trusted. A failed payment
/// is retried on the same order with a new payment idempotency key (another method may be chosen). Opened
/// again (or the app resumed), it re-reads the status first.
class PaymentScreen extends ConsumerStatefulWidget {
  const PaymentScreen({required this.orderId, super.key, this.placed, this.now = DateTime.now});

  final String orderId;

  /// The device clock for the time left to pay (tests set it); the server still decides the expiry.
  final DateTime Function() now;

  /// The placement's answer when coming from the review: its next action starts at once.
  final PlacedOrder? placed;

  /// How often the status is read while a payment is in flight.
  static const pollEvery = Duration(seconds: 2);

  @override
  ConsumerState<PaymentScreen> createState() => _PaymentScreenState();
}

class _PaymentScreenState extends ConsumerState<PaymentScreen> {
  Order? _order;
  _Phase _phase = _Phase.loading;
  String? _method;
  int _restored = 0;
  String? _toast;
  Timer? _toastTimer;
  late final AppLifecycleListener _life;

  /// Bumped when a flow ends, so a late gateway result or poll of an older flow does nothing.
  int _flow = 0;

  /// The payment in flight; a status about another (an older, failed one) is not its outcome. Empty while a
  /// new payment is being asked for; null when opened again (any outcome is the order's).
  String? _paymentId;

  /// The new payment's idempotency key, kept until the server answers it (a network or unknown error keeps
  /// it). While it is kept the methods are frozen, so the retry sends the same body: the payment may exist.
  String? _payKey;

  /// The latest payment may still capture (initiated: the wait stopped after 60 s, the hosted page was closed,
  /// or opened again while it runs). No new payment then: the button re-reads the status («تحقق من حالة الدفع»)
  /// until the payment is failed or cancelled (lead review M2); leaving keeps the order for the next start.
  bool _unsettled = false;

  /// The open payment's next action, to reopen its hosted page («متابعة الدفع») without a new payment. Null when
  /// opened again (the order answer carries no next action).
  PaymentAction? _action;

  /// The 60 s wait after the hosted page ended without an outcome: «we're still confirming your payment».
  bool _confirming = false;

  /// The last payment came back without a hosted page (the provider's session could not be opened).
  bool _noPage = false;

  /// The 15-minute timeout cancelled the order: the expired notice with «order again».
  bool _expired = false;

  /// Redraws the time left to pay each second; at zero the order is read once (the server expires it on read).
  Timer? _tick;
  bool _expiryRead = false;

  /// Polls before the screen stops waiting (about 60 s) and lets the customer leave.
  static const _maxPolls = 30;

  late final Prefs _prefs = ref.read(prefsProvider);

  PaymentRepository get _repo => ref.read(paymentRepositoryProvider);

  @override
  void initState() {
    super.initState();
    // Interrupted (3DS left, app killed by the system and restored): the server says how it ended.
    _life = AppLifecycleListener(onResume: () => unawaited(_check()));
    final placed = widget.placed;
    _order = placed?.order;
    _method = placed?.order.paymentMethod;
    _paymentId = placed?.nextAction?.paymentId;
    // Kept until the outcome is known, so a cold start after the app was killed mid-payment comes back here.
    unawaited(_prefs.setPendingPayment(widget.orderId));
    _tick = Timer.periodic(const Duration(seconds: 1), (_) => _onTick());
    if (placed?.nextAction case final action?) {
      _phase = _Phase.processing;
      WidgetsBinding.instance.addPostFrameCallback((_) => unawaited(_run(action)));
    } else {
      // A card order placed without a page: the provider's session failed; paying again opens a new one.
      _noPage = placed != null && PaymentMethodCode.gateway.contains(placed.order.paymentMethod);
      unawaited(_check());
    }
  }

  /// The time left to pay, while the order waits for a payment and none is in flight here; null otherwise.
  Duration? get _timeLeft {
    final o = _order;
    final at = o?.expiresAt;
    if (o == null || at == null || _expired || o.status != OrderStatus.pendingPayment) return null;
    if (_phase != _Phase.ready && _phase != _Phase.failed) return null;
    final left = at.difference(widget.now().toUtc());
    return left.isNegative ? Duration.zero : left;
  }

  void _onTick() {
    final left = _timeLeft;
    if (!mounted || left == null) return;
    setState(() {});
    if (left == Duration.zero && !_expiryRead) {
      _expiryRead = true; // once: the server says whether it expired, the device clock does not
      unawaited(_check());
    }
  }

  /// «Order again» after the timeout: the cart when it still holds the items, otherwise the store.
  Future<void> _orderAgain() async {
    // A reserved animal's order: the animal is back to choosing its day.
    if (_order?.reservedAnimalId case final animalId?) {
      unawaited(_prefs.setPendingPayment(null));
      context.go(Routes.animal(animalId));
      return;
    }
    var hasItems = false;
    try {
      hasItems = (await ref.read(cartRepositoryProvider).get()).lines.isNotEmpty;
    } on Object {
      hasItems = false;
    }
    if (!mounted) return;
    unawaited(_prefs.setPendingPayment(null));
    context.go(hasItems ? Routes.cart : Routes.home);
  }

  @override
  void dispose() {
    // Left with nothing in flight (after a decline, or before paying): nothing to come back to.
    if ((_phase == _Phase.failed || _phase == _Phase.ready) && !_unsettled) {
      unawaited(_prefs.setPendingPayment(null));
    }
    _life.dispose();
    _tick?.cancel();
    _toastTimer?.cancel();
    super.dispose();
  }

  void _showToast(String text) {
    _toastTimer?.cancel();
    setState(() => _toast = text);
    _toastTimer = Timer(const Duration(seconds: 4), () => mounted ? setState(() => _toast = null) : null);
  }

  Future<void> _run(PaymentAction action) async {
    final flow = _flow;
    _paymentId = action.paymentId;
    _action = action;
    _unsettled = false;
    _confirming = false;
    _noPage = false;
    setState(() => _phase = _Phase.processing);
    final result = await ref.read(paymentGatewayProvider).startPayment(context, action);
    if (!mounted || flow != _flow) return;
    await _follow(flow, once: result == GatewayResult.cancelled);
  }

  /// Reads the status until the payment ends; [once] (the gateway step was closed) reads it a single time.
  Future<void> _follow(int flow, {bool once = false}) async {
    final l10n = AppLocalizations.of(context);
    final repo = _repo;
    for (var polls = 0; mounted && flow == _flow; polls++) {
      if (polls == _maxPolls) {
        // Still open at the gateway: stop holding the customer; resume or reopening reads it again.
        _flow++;
        _unsettled = true;
        setState(() {
          _confirming = true;
          _phase = _Phase.ready;
        });
        _showToast(l10n.payStillProcessing);
        return;
      }
      final OrderPayment s;
      try {
        s = await repo.status(widget.orderId);
      } on Object catch (e) {
        if (!mounted || flow != _flow) return;
        _flow++;
        setState(() => _phase = _Phase.ready);
        _showToast(errorText(context, e));
        return;
      }
      if (!mounted || flow != _flow || _settle(s)) return;
      if (once) {
        // The hosted page was closed with the payment still open: it may capture later.
        _flow++;
        _unsettled = s.paymentStatus == PaymentStatus.initiated;
        setState(() => _phase = _Phase.ready);
        _showToast(l10n.payNotCompleted);
        return;
      }
      await Future<void>.delayed(PaymentScreen.pollEvery);
    }
  }

  /// One read of the status: on resume, when the screen is opened again, or from «تحقق من حالة الدفع» ([asked]).
  Future<void> _check({bool asked = false}) async {
    final flow = _flow;
    final repo = _repo;
    if (asked) setState(() => _phase = _Phase.processing);
    try {
      final s = await repo.status(widget.orderId);
      if (!mounted || flow != _flow || _settle(s)) return;
      if (_phase == _Phase.processing && !asked) return; // a payment in flight here: its flow reads on
      // Still unpaid with nothing in flight here: pay, retry, or (payment still open) check again later.
      _unsettled = s.paymentStatus == PaymentStatus.initiated;
      setState(() => _phase = _phase == _Phase.failed ? _Phase.failed : _Phase.ready);
      if (asked && _unsettled) _showToast(AppLocalizations.of(context).payStillProcessing);
    } on Object catch (e) {
      if (!mounted) return;
      final code = ApiError.from(e).code;
      if (code == 'NOT_FOUND' || code == PaymentError.orderNotPayable) {
        // Gone (another account, or a mock order lost with the app): nothing to come back to.
        _flow++;
        unawaited(_prefs.setPendingPayment(null));
        _unsettled = false;
        showJToast(context, message: AppLocalizations.of(context).payOrderGone, kind: JToastKind.error);
        context.go(Routes.home);
        return;
      }
      if (_phase != _Phase.loading && !asked) return;
      setState(() => _phase = _Phase.ready);
      _showToast(errorText(context, e));
    }
  }

  /// Acts on a final status and returns true; false while the payment is still open.
  bool _settle(OrderPayment s) {
    final l10n = AppLocalizations.of(context);
    final o = s.order;
    _order = o;
    _method ??= o.paymentMethod; // opened again: paying again keeps the order's method unless another is chosen
    _restored = s.walletRestored;
    final paid = o.status != OrderStatus.pendingPayment && o.status != OrderStatus.cancelled;
    final failed =
        o.status == OrderStatus.pendingPayment &&
        s.paymentStatus == PaymentStatus.failed &&
        (_paymentId == null || s.paymentId == _paymentId);
    // Cancelled on the hosted page (or by the provider): over, nothing charged; the customer may pay again.
    final dropped =
        o.status == OrderStatus.pendingPayment &&
        s.paymentStatus == PaymentStatus.cancelled &&
        _paymentId != null &&
        s.paymentId == _paymentId;
    if (dropped) {
      _flow++;
      _unsettled = false;
      setState(() => _phase = _Phase.ready);
      _showToast(l10n.payNotCompleted);
      return true;
    }
    if (!paid && !failed && o.status != OrderStatus.cancelled) {
      setState(() {});
      return false;
    }
    _flow++;
    _unsettled = false;
    if (!failed) unawaited(_prefs.setPendingPayment(null));
    // The gateway's page may still be open (resumed after 3DS): the outcome replaces it.
    Navigator.of(context).popUntil((r) => r is! PopupRoute && r.settings.name != HostedPagePaymentGateway.routeName);
    if (paid) {
      final options = ref.read(paymentMethodsProvider(widget.orderId)).value?.options ?? const [];
      context.go(Routes.orderPlaced, extra: placedArgs(o, options));
    } else if (failed) {
      if (_phase == _Phase.failed) return true; // already shown
      setState(() => _phase = _Phase.failed);
      _showToast(l10n.payDeclined);
    } else {
      // ORD-API-2's 15-minute job cancelled the unpaid order (and gave the wallet part back): say so, offer
      // «order again».
      unawaited(_prefs.setPendingPayment(null));
      setState(() {
        _expired = true;
        _confirming = false;
        _noPage = false;
        _phase = _Phase.ready;
      });
    }
    return true;
  }

  /// A new payment on the same order with the chosen method; one per tap (the button is busy meanwhile).
  Future<void> _pay(PaymentMethodOption method) async {
    final repo = _repo;
    // No hosted page is open here (processing covers it). An open payment is no obstacle: the API answers the same
    // method with that payment and its page, and another method with PAYMENT_IN_PROGRESS.
    if (_phase == _Phase.processing || _expired) return;
    final flow = _flow;
    _paymentId = ''; // the old payment's failure is not this attempt's
    final key = _payKey ??= newIdempotencyKey();
    setState(() => _phase = _Phase.processing);
    unawaited(_prefs.setPendingPayment(widget.orderId));
    try {
      final placed = await repo.retry(orderId: widget.orderId, method: method.method, idempotencyKey: key);
      _payKey = null; // answered: the next attempt is a new payment
      if (!mounted || flow != _flow) return;
      if (placed.nextAction case final action?) {
        await _run(action);
      } else if (PaymentMethodCode.gateway.contains(method.method)) {
        // A card payment without a page: the provider's session failed. Nothing to wait for; try again.
        setState(() {
          _noPage = true;
          _unsettled = false;
          _phase = _Phase.ready;
        });
      } else {
        await _follow(flow); // COD or wallet: settled at once
      }
    } on Object catch (e) {
      final code = ApiError.from(e).code;
      // A refusal with a code is a definite answer; without one the payment may exist: same key next time.
      if (code != ApiError.network && code != ApiError.unknown) _payKey = null;
      if (!mounted || flow != _flow) return;
      if (code == PaymentError.orderNotPayable) return _check();
      if (code == PaymentError.methodNotAvailable || code == OrderError.walletInsufficient) {
        ref.invalidate(paymentMethodsProvider(widget.orderId)); // stay and read the methods again
      }
      if (code == PaymentError.paymentInProgress) {
        // An earlier payment with another method is still open at the provider: finish it or wait for it to end.
        _paymentId = null;
        _unsettled = true;
        await _check(asked: true);
        if (mounted) _showToast(AppLocalizations.of(context).payInProgressOther);
        return;
      }
      setState(() => _phase = _Phase.ready);
      _showToast(errorText(context, e));
    }
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final lang = context.lang;
    final methods = ref.watch(paymentMethodsProvider(widget.orderId));
    final options = methods.value?.options ?? const <PaymentMethodOption>[];
    final chosen = chosenMethod(options, _method);
    final busy = _phase == _Phase.processing || _phase == _Phase.loading;
    final o = _order;
    final left = _timeLeft;
    final warn = _expired || _noPage;
    final notice = _expired
        ? l10n.payExpired
        : _noPage
        ? l10n.payNoPage
        : _confirming && _unsettled
        ? l10n.payConfirming
        : left != null
        ? l10n.payTimeLeft(_clockText(left))
        : null;

    final body = ListView(
      padding: const EdgeInsets.all(JSpace.s16),
      children: [
        const CheckoutSteps(step: 2),
        const SizedBox(height: JSpace.s8),
        if (notice != null) ...[
          PaymentNotice(text: notice, warn: warn),
          const SizedBox(height: JSpace.s8),
        ],
        if (o == null)
          for (var i = 0; i < 4; i++) const JSkeletonRow()
        else ...[
          SummaryCard(
            title: l10n.reviewItemsFrom(o.items.length, o.vendorName.of(lang)),
            items: [for (final i in o.items) '${i.name.of(lang)} × ${i.quantity}'].join(lang == 'en' ? ', ' : '، '),
            when: () {
              final day = dayText(context, calendarDate(o.deliveryDate));
              if (o.window == null) return day;
              return '$day · ${windowText(l10n, o.window!)}';
            }(),
            where: o.fulfilment == Fulfilment.delivery
                ? (o.addressSnapshot == null ? null : l10n.reviewDeliveryTo(addressPlace(context, o.addressSnapshot!)))
                : (o.pickupSnapshot == null ? null : l10n.reviewPickupFrom(o.pickupSnapshot!.name.of(lang))),
          ),
          const SizedBox(height: JSpace.s8),
          CartTotals.values(
            subtotal: o.subtotal,
            discount: o.discount,
            couponCode: o.couponCode,
            pointsDiscount: o.pointsDiscount,
            deliveryFee: o.fulfilment == Fulfilment.delivery ? o.deliveryFee : null,
            deposit: o.deposit,
            visitFeeCredit: o.visitFeeCredit,
            vat: o.vatAmount,
            total: o.total,
          ),
        ],
        const SizedBox(height: JSpace.s8),
        PaymentMethodsCard(
          methods: methods,
          chosen: chosen,
          // A kept key (no answer yet) belongs to one method; an expired order takes none.
          frozen: busy || _payKey != null || _expired,
          onChoose: (m) => setState(() => _method = m),
          onRetry: () => ref.invalidate(paymentMethodsProvider(widget.orderId)),
          notice: [
            if (o != null && o.walletAmount > 0) l10n.payWalletPart(formatHalalas(o.walletAmount)),
            if (_restored > 0) l10n.payWalletRestored(formatHalalas(_restored)),
          ].join('\n').nullIfEmpty,
        ),
        const SizedBox(height: JSpace.s8),
        Text(l10n.reviewTerms, style: JText.bodyM.copyWith(color: JColors.ink2)),
      ],
    );

    return PopScope(
      canPop: _phase != _Phase.processing, // the outcome must be seen
      child: CheckoutPage(
        body: body,
        onBack: _phase == _Phase.processing ? null : () => popOrHome(context),
        overlay: _toast == null ? null : JToast(message: _toast!, kind: JToastKind.error),
        button: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            if (_expired)
              JButton(label: l10n.payOrderAgain, expand: true, onPressed: () => unawaited(_orderAgain()))
            else ...[
              if (_unsettled && !busy) ...[
                // The open payment's hosted page again (same method): the same url, no new payment.
                if (_action != null && chosen?.method == _action!.method)
                  JButton(label: l10n.payContinue, expand: true, onPressed: () => _run(_action!))
                else
                  // Its page is not known here (opened again, or the session failed), or another method: pay again.
                  // The API answers the same method with that payment's page (or a new session), another method
                  // with PAYMENT_IN_PROGRESS.
                  JButton(
                    label: _noPage ? l10n.retry : l10n.payNow,
                    expand: true,
                    onPressed: chosen == null || o == null ? null : () => _pay(chosen),
                  ),
                const SizedBox(height: JSpace.s8),
              ],
              JButton(
                label: _unsettled
                    ? l10n.payCheckStatus
                    : _phase == _Phase.failed || _noPage
                    ? l10n.retry
                    : l10n.reviewConfirm,
                expand: true,
                variant: _unsettled && !busy ? JButtonVariant.secondary : JButtonVariant.primary,
                loading: busy,
                onPressed: _unsettled
                    ? () => _check(asked: true)
                    : chosen == null || o == null
                    ? null
                    : () => _pay(chosen),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

/// mm:ss for the time left to pay (under 15 minutes).
String _clockText(Duration d) =>
    '${d.inMinutes.toString().padLeft(2, '0')}:${(d.inSeconds % 60).toString().padLeft(2, '0')}';

extension on String {
  String? get nullIfEmpty => isEmpty ? null : this;
}
