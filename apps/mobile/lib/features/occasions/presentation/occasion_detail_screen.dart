import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/errors/error_text.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/cart/presentation/cart_screen.dart' show CartCard;
import 'package:jazlah/features/catalog/presentation/catalog_widgets.dart';
import 'package:jazlah/features/checkout/data/order_repository.dart' show newIdempotencyKey;
import 'package:jazlah/features/occasions/data/occasions_repository.dart';
import 'package:jazlah/features/occasions/domain/occasion.dart';
import 'package:jazlah/features/occasions/presentation/occasion_detail_widgets.dart';
import 'package:jazlah/features/occasions/presentation/occasions_providers.dart';
import 'package:jazlah/features/orders/presentation/order_widgets.dart' show orderTimestamp;
import 'package:jazlah/features/payment/data/payment_gateway.dart' show GatewayResult;
import 'package:jazlah/features/payment/domain/payment_method.dart';
import 'package:jazlah/features/payment/presentation/payment_providers.dart';
import 'package:jazlah/features/payment/presentation/payment_widgets.dart';
import 'package:jazlah/l10n/app_localizations.dart';

/// OCC-MOB-1 (#124): one request: status, quote, accept, request change, payment parts, cancel, the linked order
/// (Figma 60 screens 4 Quote and 5 Payment). Every button comes from `allowedActions`; every action's answer is the
/// detail, so the screen re-reads it (and the list) after each one, refused or not.
class OccasionDetailScreen extends ConsumerStatefulWidget {
  const OccasionDetailScreen({required this.id, super.key});

  final String id;

  /// How often the detail is read after the hosted page, until the part leaves `pending` (as charity does).
  static const pollEvery = Duration(seconds: 2);

  @override
  ConsumerState<OccasionDetailScreen> createState() => _OccasionDetailScreenState();
}

class _OccasionDetailScreenState extends ConsumerState<OccasionDetailScreen> {
  /// The action running now: its button spins, the others are disabled (no double submit).
  OccasionAction? _busy;
  String? _method;

  /// The pay attempt's key, kept only for a retry of the same part and method whose answer may have been lost
  /// (it replays that attempt). Once the payment page was shown and closed, the next tap gets a new key: the same
  /// key would reopen the old page (client, #959).
  String? _payKey;
  (OccasionPaymentPartKind, String)? _payFor;

  /// Back in the app (from the bank's app or another one): a fresh read, unless a pay step is still running.
  late final AppLifecycleListener _lifecycle;

  @override
  void initState() {
    super.initState();
    _lifecycle = AppLifecycleListener(
      onResume: () {
        if (_busy == null) ref.invalidate(occasionDetailProvider(widget.id));
      },
    );
  }

  @override
  void dispose() {
    _lifecycle.dispose();
    super.dispose();
  }

  Future<void> _act(OccasionAction a, Future<void> Function(OccasionsRepository repo) call) async {
    if (_busy != null) return;
    setState(() => _busy = a);
    final container = ProviderScope.containerOf(context, listen: false);
    try {
      await call(ref.read(occasionsRepositoryProvider));
    } on Object catch (e) {
      if (mounted) _fail(e);
    } finally {
      container
        ..invalidate(occasionDetailProvider(widget.id))
        ..invalidate(occasionsListProvider);
      if (mounted) setState(() => _busy = null);
    }
  }

  void _fail(Object e) {
    final l10n = AppLocalizations.of(context);
    final message = switch (ApiError.from(e).code) {
      'OCCASION_QUOTE_EXPIRED' => l10n.occErrQuoteExpired,
      'OCCASION_ACTION_NOT_ALLOWED' => l10n.occErrActionNotAllowed,
      'DAY_FULL' => l10n.occErrDayFull,
      // §5.1: a paid request whose order is `preparing` or later.
      'CANCEL_NOT_ALLOWED' => l10n.cancelNotAllowedBody,
      _ => errorText(context, e),
    };
    showJToast(context, message: message, kind: JToastKind.error);
  }

  Future<void> _pay(OccasionAction a, OccasionPaymentPartKind part, String method) => _act(a, (repo) async {
    if (_payFor != (part, method)) {
      _payFor = (part, method);
      _payKey = newIdempotencyKey();
    }
    try {
      final r = await repo.pay(
        widget.id,
        part: part,
        method: method,
        idempotencyKey: _payKey,
        locale: Localizations.localeOf(context).languageCode,
      );
      var d = r.occasion;
      if (r.next case final next? when mounted) {
        // The page says nothing of the outcome (finished or cancelled): the re-read detail does.
        final result = await ref.read(paymentGatewayProvider).startPayment(context, next);
        // Closed without paying: one read, so the button is back at once (client, #959), not a minute of polling.
        _payFor = null;
        d = await _settled(repo, d, reads: result == GatewayResult.cancelled ? 1 : 30);
      }
      if (!d.payPending) _payFor = null;
    } on Object catch (e) {
      final code = ApiError.from(e).code;
      if (code != ApiError.network && code != ApiError.unknown) _payFor = null;
      rethrow;
    }
  });

  /// Reads the detail until no part is `pending`, up to [reads] times 2 s apart; the last read otherwise.
  Future<OccasionDetail> _settled(OccasionsRepository repo, OccasionDetail started, {required int reads}) async {
    var d = started;
    for (var i = 0; i < reads && d.payPending && mounted; i++) {
      if (i > 0) await Future<void>.delayed(OccasionDetailScreen.pollEvery);
      try {
        d = await repo.detail(widget.id);
      } on Object {
        // Still pending as far as we know: the key stays, the screen's re-read shows how it ends.
        return d;
      }
    }
    return d;
  }

  Future<void> _requestChange() async {
    final note = await showJBottomSheet<String>(
      context,
      title: AppLocalizations.of(context).occRequestChangeTitle,
      builder: (_) => const _NoteSheet(),
    );
    if (note == null || !mounted) return;
    await _act(OccasionAction.requestChange, (repo) => repo.requestChange(widget.id, note));
  }

  Future<void> _cancel(int refund, {required bool wallet}) async {
    final refundTo = await showJBottomSheet<String>(
      context,
      title: AppLocalizations.of(context).occCancelConfirmTitle,
      builder: (_) => _CancelSheet(refund: refund, wallet: wallet),
    );
    if (refundTo == null || !mounted) return;
    await _act(OccasionAction.cancel, (repo) => repo.cancel(widget.id, refundTo: refund > 0 ? refundTo : null));
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final detail = ref.watch(occasionDetailProvider(widget.id));
    final d = detail.value;
    final Widget body;
    if (d == null && detail.hasError) {
      body = Center(
        child: CatalogErrorPanel(
          error: detail.error!,
          title: l10n.occQuoteError,
          body: l10n.occCheckConnection,
          onRetry: () => ref.invalidate(occasionDetailProvider(widget.id)),
        ),
      );
    } else if (d == null) {
      body = ListView(
        padding: const EdgeInsets.all(JSpace.s16),
        children: [
          for (var i = 0; i < 3; i++) ...[const JSkeletonRow(), const SizedBox(height: JSpace.s12)],
        ],
      );
    } else {
      body = RefreshIndicator(
        onRefresh: () => ref.refresh(occasionDetailProvider(widget.id).future),
        child: ListView(
          padding: EdgeInsets.fromLTRB(
            JSpace.s16,
            JSpace.s16,
            JSpace.s16,
            JSpace.s16 + MediaQuery.viewPaddingOf(context).bottom,
          ),
          children: _sections(context, d),
        ),
      );
    }
    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: Column(
          children: [
            JAppHeader.page(
              title: d == null ? l10n.occMine : l10n.occNumber(d.number),
              cartLabel: l10n.cart,
              onBack: () => popOrHome(context),
            ),
            Expanded(child: body),
          ],
        ),
      ),
    );
  }

  List<Widget> _sections(BuildContext context, OccasionDetail d) {
    final l10n = AppLocalizations.of(context);
    const gap = SizedBox(height: JSpace.s16);
    final beforeAccept = const {OccasionStatus.needsQuote, OccasionStatus.quoted, OccasionStatus.expired}.contains(
      d.status,
    );
    final wallet = ref.watch(featureOnProvider(Feature.wallet));
    final payable = d.paymentMethods.where((m) => m != PaymentMethodCode.cod).toList();
    final method = payable.contains(_method) ? _method! : payable.firstOrNull;
    final pays = [
      if (d.can(OccasionAction.payDeposit) && d.depositHalalas != null)
        (OccasionAction.payDeposit, OccasionPaymentPartKind.deposit, d.depositHalalas!),
      if (d.can(OccasionAction.payFull))
        (OccasionAction.payFull, OccasionPaymentPartKind.full, d.totalHalalas - d.prepaidHalalas),
      if (d.can(OccasionAction.payBalance) && d.balanceHalalas != null)
        (OccasionAction.payBalance, OccasionPaymentPartKind.balance, d.balanceHalalas!),
    ];

    Widget button(
      OccasionAction a,
      String label,
      VoidCallback f, {
      JButtonVariant v = JButtonVariant.primary,
      bool enabled = true,
    }) => Padding(
      padding: const EdgeInsets.only(top: JSpace.s8),
      child: JButton(
        label: label,
        expand: true,
        variant: v,
        loading: _busy == a,
        onPressed: _busy == null && enabled ? f : null,
      ),
    );

    return [
      _HeaderCard(d: d),
      gap,
      if (d.status == OccasionStatus.needsQuote) _AwaitingCard(d: d) else if (d.quote != null) _QuoteCard(d: d),
      if (d.status == OccasionStatus.expired) ...[
        gap,
        OccasionNote(title: l10n.occExpiredBannerTitle, body: l10n.occExpiredBannerBody),
      ],
      if (d.status == OccasionStatus.cancelled) ...[
        gap,
        OccasionNote(
          title: switch (d.cancelledBy) {
            'customer' => l10n.occCancelledByCustomer,
            'admin' => l10n.occCancelledByAdmin,
            _ => l10n.occCancelledBySystem,
          },
          body: d.cancelReason,
        ),
      ],
      // Before acceptance the split (Figma Quote); from then on the parts with their pills (Figma Payment).
      if (beforeAccept) ...[
        if (d.depositHalalas != null) ...[gap, _DepositCard(d: d)],
      ] else if (d.payments.isNotEmpty) ...[
        gap,
        _PartsCard(d: d),
      ],
      if (pays.isNotEmpty && payable.isNotEmpty) ...[
        gap,
        PaymentMethodsCard(
          methods: AsyncData(PaymentMethods(options: [for (final m in payable) PaymentMethodOption(method: m)])),
          chosen: method == null ? null : PaymentMethodOption(method: method),
          frozen: _busy != null,
          onChoose: (m) => setState(() => _method = m),
          onRetry: () {},
        ),
      ],
      const SizedBox(height: JSpace.s8),
      if (d.can(OccasionAction.accept))
        button(
          OccasionAction.accept,
          l10n.occAccept,
          () => unawaited(_act(OccasionAction.accept, (repo) => repo.acceptQuote(widget.id))),
        ),
      for (final (a, part, amount) in pays)
        if (method != null)
          button(
            a,
            switch (part) {
              OccasionPaymentPartKind.deposit => l10n.occPayDeposit(formatHalalas(amount)),
              OccasionPaymentPartKind.full => l10n.occPayFull(formatHalalas(amount)),
              OccasionPaymentPartKind.balance => l10n.occPayBalance(formatHalalas(amount)),
            },
            () => unawaited(_pay(a, part, method)),
            v: a == OccasionAction.payFull ? JButtonVariant.secondary : JButtonVariant.primary,
            // An open attempt (its part shows «قيد الدفع») blocks the other parts; its own part can be paid again
            // after the page was closed without paying (client, #959): a new key starts a new attempt.
            enabled: d.pendingPart == null || d.pendingPart!.part == part,
          ),
      if (d.can(OccasionAction.chooseCodBalance))
        button(
          OccasionAction.chooseCodBalance,
          l10n.occCodBalance,
          () => unawaited(_act(OccasionAction.chooseCodBalance, (repo) => repo.balanceCod(widget.id))),
          v: JButtonVariant.secondary,
        ),
      if (d.can(OccasionAction.requestChange))
        button(
          OccasionAction.requestChange,
          d.status == OccasionStatus.expired ? l10n.occRequestNewQuote : l10n.occRequestChange,
          () => unawaited(_requestChange()),
          v: d.status == OccasionStatus.expired ? JButtonVariant.primary : JButtonVariant.secondary,
        ),
      if (d.orderId case final orderId?)
        Padding(
          padding: const EdgeInsets.only(top: JSpace.s8),
          child: JButton(
            label: l10n.occTrackOrder,
            expand: true,
            variant: JButtonVariant.secondary,
            onPressed: () => unawaited(context.push(Routes.order(orderId))),
          ),
        ),
      if (d.can(OccasionAction.cancel))
        button(
          OccasionAction.cancel,
          l10n.occCancel,
          () => unawaited(_cancel(d.refundOnCancelHalalas ?? 0, wallet: wallet)),
          v: JButtonVariant.ghost,
        ),
    ];
  }
}

/// The photo of the first line, the summary, the day and window, where, the host and the guests.
class _HeaderCard extends StatelessWidget {
  const _HeaderCard({required this.d});

  final OccasionDetail d;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final lang = context.lang;
    final muted = JText.bodyM.copyWith(color: JColors.ink2);
    final where = switch (d.pickupPoint) {
      final p? => l10n.occPickupAt(p.name.of(lang), p.address.of(lang)),
      null => d.address?.text,
    };
    return CartCard(
      gap: JSpace.s8,
      padding: JSpace.s16,
      children: [
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            ClipRRect(
              borderRadius: BorderRadius.circular(JRadius.sm),
              child: SizedBox(width: 56, height: 56, child: CatalogImage(d.lines.firstOrNull?.imageUrl)),
            ),
            const SizedBox(width: JSpace.s12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(d.type.name.of(lang), style: JText.h3),
                  Text(d.summary.of(lang), style: JText.labelM),
                ],
              ),
            ),
            const SizedBox(width: JSpace.s8),
            occasionStatusBadge(l10n, d.status),
          ],
        ),
        Text(l10n.occRiyadhTime(occasionDayText(context, d.eventDate)), style: muted),
        Text(
          occasionWindowText(l10n, d.window.start, d.window.end, delivery: d.fulfilment != OccasionFulfilment.pickup),
          style: muted,
        ),
        if (where != null) Text(where, style: muted),
        if (d.locationNote case final note? when note.isNotEmpty) Text(note, style: muted),
        OccasionKv(l10n.occHost, d.hostName),
        if (d.guestCount case final g?) OccasionKv(l10n.occGuests, l10n.occGuestCount(g)),
      ],
    );
  }
}

/// `needs_quote` (Figma Quote/Empty): the team is pricing it; why, and the customer's change note.
class _AwaitingCard extends StatelessWidget {
  const _AwaitingCard({required this.d});

  final OccasionDetail d;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final reason = occasionReviewText(l10n, d.reviewReason);
    return CartCard(
      gap: JSpace.s8,
      padding: JSpace.s16,
      children: [
        Row(
          children: [
            const Icon(JIcons.clock, size: 24, color: JColors.warning),
            const SizedBox(width: JSpace.s8),
            Expanded(child: Text(l10n.occAwaitingQuoteTitle, style: JText.h3)),
          ],
        ),
        Text(l10n.occAwaitingQuoteBody, style: JText.bodyM.copyWith(color: JColors.ink2)),
        if (reason != null) Text(reason, style: JText.bodyM.copyWith(color: JColors.ink2)),
        if (d.changeRequestNote case final note?) OccasionKv(l10n.occChangeNote, note),
        const SizedBox(height: JSpace.s4),
        OccasionKv(l10n.occEstimate, l10n.productPrice(formatHalalas(d.totalHalalas))),
        if (d.prepaidHalalas > 0) _prepaid(l10n, d),
      ],
    );
  }
}

/// The breakdown rows as the API sends them; the `vat` row is a label inside the total, never added.
class _QuoteCard extends StatelessWidget {
  const _QuoteCard({required this.d});

  final OccasionDetail d;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final lang = context.lang;
    final expired = d.status == OccasionStatus.expired;
    final until = d.quoteExpiresAt;
    final vat = d.breakdown.where((b) => b.kind == BreakdownKind.vat).firstOrNull;
    final showValidity =
        expired || (until != null && (d.status == OccasionStatus.quoted || d.status == OccasionStatus.accepted));
    return CartCard(
      gap: JSpace.s8,
      padding: JSpace.s16,
      children: [
        // Wrap, not Row: at 375 pt the date and time don't fit beside the title (P5U3-2).
        Wrap(
          alignment: WrapAlignment.spaceBetween,
          crossAxisAlignment: WrapCrossAlignment.center,
          spacing: JSpace.s8,
          runSpacing: JSpace.s8,
          children: [
            Text(l10n.occQuoteTitle, style: JText.h3),
            if (showValidity)
              JBadge(
                label: expired ? l10n.occQuoteExpired : l10n.occValidUntil(orderTimestamp(l10n, until!)),
                type: expired ? JBadgeType.danger : JBadgeType.info,
                size: JBadgeSize.s,
              ),
          ],
        ),
        for (final b in d.breakdown)
          if (b.kind != BreakdownKind.vat)
            OccasionKv(b.label.of(lang), l10n.productPrice(formatHalalas(b.amountHalalas))),
        const Divider(color: JColors.line, height: JSpace.s8),
        OccasionKv(l10n.occTotal, l10n.productPrice(formatHalalas(d.totalHalalas)), bold: true),
        Text(vat?.label.of(lang) ?? l10n.occVatIncluded, style: JText.caption.copyWith(color: JColors.muted)),
        if (d.quote?.note case final note? when note.isNotEmpty) OccasionKv(l10n.occStoreNote, note),
      ],
    );
  }
}

/// What the linked animal already paid; the amounts beside it are net of it.
Widget _prepaid(AppLocalizations l10n, OccasionDetail d) =>
    OccasionKv(l10n.occAnimalPrepaid, l10n.productPrice(formatHalalas(d.prepaidHalalas)));

/// Before any payment: the deposit due at acceptance and the balance after it.
class _DepositCard extends StatelessWidget {
  const _DepositCard({required this.d});

  final OccasionDetail d;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return CartCard(
      gap: JSpace.s8,
      padding: JSpace.s16,
      children: [
        OccasionKv(
          // Net of a linked animal's prepaid amount, the deposit is no longer that percentage.
          d.prepaidHalalas > 0 ? l10n.animalDeposit : l10n.occDepositAtAccept(d.depositPct ?? 0),
          l10n.productPrice(formatHalalas(d.depositHalalas!)),
        ),
        if (d.prepaidHalalas > 0) _prepaid(l10n, d),
        if (d.balanceHalalas case final b?) OccasionKv(l10n.occBalance, l10n.productPrice(formatHalalas(b))),
      ],
    );
  }
}

/// «الدفع» (Figma Payment): each part with its pill, refunds, when the balance is due or that it is still locked.
class _PartsCard extends StatelessWidget {
  const _PartsCard({required this.d});

  final OccasionDetail d;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final pct = d.depositPct ?? 0;
    final balance = d.part(OccasionPaymentPartKind.balance);
    return CartCard(
      gap: JSpace.s12,
      padding: JSpace.s16,
      children: [
        Text(l10n.occPaymentTitle, style: JText.h3),
        for (final p in d.payments)
          Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(switch (p.part) {
                      OccasionPaymentPartKind.deposit =>
                        d.prepaidHalalas > 0 ? l10n.animalDeposit : l10n.occDepositPart(pct),
                      OccasionPaymentPartKind.balance =>
                        d.prepaidHalalas > 0 ? l10n.occBalance : l10n.occBalancePart(100 - pct),
                      OccasionPaymentPartKind.full => l10n.occFullPart,
                    }, style: JText.bodyM.copyWith(color: JColors.ink2)),
                    Text(l10n.productPrice(formatHalalas(p.amountHalalas)), style: JText.h3),
                    if (p.refundedHalalas > 0)
                      Text(
                        l10n.occRefundAmount(formatHalalas(p.refundedHalalas)),
                        style: JText.bodyM.copyWith(color: JColors.success),
                      ),
                  ],
                ),
              ),
              const SizedBox(width: JSpace.s8),
              _partBadge(l10n, p.status),
            ],
          ),
        if (d.prepaidHalalas > 0) _prepaid(l10n, d),
        OccasionKv(l10n.occTotal, l10n.productPrice(formatHalalas(d.totalHalalas)), bold: true),
        if (d.refunds.isNotEmpty) ...[
          Text(l10n.occRefunds, style: JText.labelM),
          for (final r in d.refunds)
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  r.destination == 'wallet' ? l10n.occRefundWallet : l10n.occRefundCard,
                  style: JText.bodyM.copyWith(color: JColors.ink2),
                ),
                Text(
                  l10n.occRefundRow(formatHalalas(r.amountHalalas), switch (r.status) {
                    'succeeded' => l10n.occRefundSucceeded,
                    'failed' => l10n.occRefundFailed,
                    _ => l10n.occRefundPending,
                  }),
                  style: JText.labelM,
                ),
              ],
            ),
        ],
        if (d.balanceDueAt case final due? when balance?.status == OccasionPartStatus.due)
          Text(l10n.occBalanceDueBy(orderTimestamp(l10n, due)), style: JText.labelM.copyWith(color: JColors.warning)),
        if (balance?.status == OccasionPartStatus.locked && d.status != OccasionStatus.cancelled)
          OccasionNote(title: l10n.occBalanceLockedTitle, warn: false),
      ],
    );
  }
}

Widget _partBadge(AppLocalizations l10n, OccasionPartStatus s) {
  final (label, type) = switch (s) {
    OccasionPartStatus.paid => (l10n.occPartPaid, JBadgeType.success),
    OccasionPartStatus.due => (l10n.occPartDue, JBadgeType.warning),
    OccasionPartStatus.pending => (l10n.occPartPending, JBadgeType.info),
    OccasionPartStatus.cod => (l10n.occPartCod, JBadgeType.info),
    OccasionPartStatus.refunded => (l10n.occPartRefunded, JBadgeType.neutral),
    OccasionPartStatus.locked => (l10n.occPartLocked, JBadgeType.neutral),
    OccasionPartStatus.voided => (l10n.occPartVoid, JBadgeType.danger), // as the cancelled request badge
  };
  return JBadge(label: label, type: type, size: JBadgeSize.s);
}

/// «ماذا تريد أن نعدّل؟»: a note of 1–500 characters; pops it trimmed.
class _NoteSheet extends StatefulWidget {
  const _NoteSheet();

  @override
  State<_NoteSheet> createState() => _NoteSheetState();
}

class _NoteSheetState extends State<_NoteSheet> {
  static const max = 500;
  final _note = TextEditingController();

  @override
  void dispose() {
    _note.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final text = _note.text.trim();
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        JTextField(
          controller: _note,
          placeholder: l10n.occRequestChangeHint,
          maxLines: 4,
          inputFormatters: [LengthLimitingTextInputFormatter(max)],
          helperText: '${_note.text.length}/$max',
          onChanged: (_) => setState(() {}),
        ),
        const SizedBox(height: JSpace.s16),
        JButton(
          label: l10n.occRequestChangeSend,
          expand: true,
          onPressed: text.isEmpty ? null : () => Navigator.of(context).pop(text),
        ),
        // No keyboard spacer here: JBottomSheet already pads by the keyboard (a second one overflowed at 375 pt).
      ],
    );
  }
}

/// The cancel confirmation: what it refunds now and, when something is refunded, where to. Pops the `refundTo`
/// (`card` / `wallet`), or null to keep the request.
class _CancelSheet extends StatefulWidget {
  const _CancelSheet({required this.refund, required this.wallet});

  final int refund;

  /// The wallet flag: a refund can go to the wallet only while it is on.
  final bool wallet;

  @override
  State<_CancelSheet> createState() => _CancelSheetState();
}

class _CancelSheetState extends State<_CancelSheet> {
  var _to = 'card';

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final refund = widget.refund;
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text(l10n.occCancelConfirmBody, style: JText.bodyM.copyWith(color: JColors.ink2)),
        const SizedBox(height: JSpace.s8),
        Text(refund > 0 ? l10n.occRefundAmount(formatHalalas(refund)) : l10n.occNoRefund, style: JText.labelM),
        if (refund > 0 && widget.wallet) ...[
          const SizedBox(height: JSpace.s12),
          Text(l10n.occRefundTo, style: JText.labelM),
          for (final (to, label) in [('card', l10n.occRefundCard), ('wallet', l10n.occRefundWallet)])
            Align(
              alignment: AlignmentDirectional.centerStart,
              child: JRadio(checked: _to == to, label: label, onTap: () => setState(() => _to = to)),
            ),
        ],
        const SizedBox(height: JSpace.s16),
        JButton(
          label: l10n.occCancelConfirm,
          expand: true,
          variant: JButtonVariant.danger,
          onPressed: () => Navigator.of(context).pop(_to),
        ),
        const SizedBox(height: JSpace.s8),
        JButton(
          label: l10n.occKeep,
          expand: true,
          variant: JButtonVariant.ghost,
          onPressed: () => Navigator.of(context).pop(),
        ),
      ],
    );
  }
}
