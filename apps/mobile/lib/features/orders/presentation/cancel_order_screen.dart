import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/adha/domain/adha.dart';
import 'package:jazlah/features/cart/presentation/cart_screen.dart';
import 'package:jazlah/features/catalog/presentation/catalog_widgets.dart';
import 'package:jazlah/features/checkout/data/order_repository.dart';
import 'package:jazlah/features/orders/data/cancellation_repository.dart';
import 'package:jazlah/features/orders/presentation/orders_providers.dart';
import 'package:jazlah/l10n/app_localizations.dart';

enum _Step { reason, refund, done }

/// Refusals that end the flow (the not-allowed state) and re-read the order.
const Set<String> _refusals = {'CANCEL_NOT_ALLOWED', AdhaError.cancelWindowClosed};

/// «إلغاء الطلب» (CAN-MOB-1 #94): the reason (Figma 135-64828), where the money goes back (135-64871, its
/// loading 135-65023, error 135-65116 and not-allowed 135-65212 states), then done (135-64992).
class CancelOrderScreen extends ConsumerStatefulWidget {
  const CancelOrderScreen({required this.id, super.key});

  final String id;

  @override
  ConsumerState<CancelOrderScreen> createState() => _CancelOrderScreenState();
}

class _CancelOrderScreenState extends ConsumerState<CancelOrderScreen> {
  _Step _step = _Step.reason;
  CancelReason? _reason;
  RefundDestination _to = RefundDestination.wallet;
  final _note = TextEditingController();
  var _busy = false;

  /// One key for this cancellation: a retry after a lost answer cancels once.
  final String _key = newIdempotencyKey();

  /// The refusal that ends the flow: CANCEL_NOT_ALLOWED, or ADHA_CANCEL_WINDOW_CLOSED past the Adha deadline.
  String? _refusal;
  int _refunded = 0;

  @override
  void dispose() {
    _note.dispose();
    super.dispose();
  }

  /// The order changed under the screen (its `canCancel`): read it again.
  void _reread() => ref
    ..invalidate(orderDetailProvider(widget.id))
    ..invalidate(ordersProvider);

  void _back() => _step == _Step.refund ? setState(() => _step = _Step.reason) : popOrHome(context);

  Future<void> _confirm(CancelQuote q) async {
    setState(() => _busy = true);
    try {
      await ref
          .read(cancellationRepositoryProvider)
          .cancel(
            widget.id,
            reason: _reason!,
            to: q.originalAllowed ? _to : RefundDestination.wallet,
            note: _note.text.trim(),
            idempotencyKey: _key,
          );
      ref
        ..invalidate(orderDetailProvider(widget.id))
        ..invalidate(ordersProvider);
      if (!mounted) return;
      setState(() {
        _step = _Step.done;
        _refunded = q.refund;
      });
    } on Object catch (e) {
      if (!mounted) return;
      final code = ApiError.from(e).code;
      if (_refusals.contains(code)) {
        _reread();
        setState(() => _refusal = code);
      } else {
        showJToast(context, message: AppLocalizations.of(context).cancelFailed, kind: JToastKind.error);
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final detail = ref.watch(orderDetailProvider(widget.id)).value;
    final quote = _step == _Step.reason ? null : ref.watch(cancelQuoteProvider(widget.id));
    if (_step != _Step.reason) {
      ref.listen(cancelQuoteProvider(widget.id), (_, next) {
        if (next.error case final e? when _refusals.contains(ApiError.from(e).code)) {
          unawaited(Future.microtask(_reread));
        }
      });
    }
    final quoteRefusal = switch (quote) {
      AsyncValue(:final error?) when _refusals.contains(ApiError.from(error).code) => ApiError.from(error).code,
      _ => null,
    };
    final refusal = _refusal ?? quoteRefusal;
    final notAllowed = refusal != null;

    final Widget body;
    Widget? footer;
    if (notAllowed) {
      body = Center(
        child: JEmptyState(
          kind: JEmptyStateKind.denied,
          title: l10n.cancelNotAllowedTitle,
          body: refusal == AdhaError.cancelWindowClosed ? l10n.adhaErrCancelWindowClosed : l10n.cancelNotAllowedBody,
          actionLabel: l10n.cancelBackToOrder,
          onAction: () => popOrHome(context),
        ),
      );
    } else if (_step == _Step.done) {
      body = _Done(refund: _refunded, toWallet: _to == RefundDestination.wallet);
      footer = JButton(label: l10n.cancelBackToOrders, expand: true, onPressed: () => context.go(Routes.orders));
    } else if (_step == _Step.reason) {
      final o = detail?.order;
      body = ListView(
        padding: const EdgeInsets.all(JSpace.s16),
        children: [
          Text(l10n.cancelReasonTitle, style: JText.h2),
          const SizedBox(height: JSpace.s4),
          if (o != null)
            Text(
              '${l10n.ordersNumber(o.number)} · ${l10n.productPrice(formatHalalas(o.total))}',
              style: JText.bodyM.copyWith(color: JColors.ink2),
            ),
          const SizedBox(height: JSpace.s16),
          CartCard(
            gap: JSpace.s8,
            padding: JSpace.s16,
            children: [
              for (final r in CancelReason.values)
                JRadio(
                  checked: _reason == r,
                  label: cancelReasonLabel(l10n, r),
                  onTap: () => setState(() => _reason = r),
                ),
            ],
          ),
          if (_reason == CancelReason.other) ...[
            const SizedBox(height: JSpace.s16),
            JTextField(controller: _note, placeholder: l10n.cancelOtherHint, maxLines: 3),
          ],
        ],
      );
      footer = JButton(
        label: l10n.cancelContinue,
        expand: true,
        onPressed: _reason == null ? null : () => setState(() => _step = _Step.refund),
      );
    } else if (quote!.value case final q?) {
      body = _Refund(
        quote: q,
        to: _to,
        onTo: _busy ? null : (to) => setState(() => _to = to),
      );
      footer = Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          JButton(
            label: l10n.cancelConfirm,
            variant: JButtonVariant.danger,
            expand: true,
            loading: _busy,
            onPressed: _busy ? null : () => _confirm(q),
          ),
          const SizedBox(height: JSpace.s8),
          JButton(label: l10n.back, variant: JButtonVariant.ghost, expand: true, onPressed: _busy ? null : _back),
        ],
      );
    } else if (quote.hasError) {
      body = Center(
        child: JEmptyState(
          kind: JEmptyStateKind.error,
          title: l10n.cancelQuoteError,
          body: l10n.ordersErrorBody,
          actionLabel: l10n.retry,
          onAction: () => ref.invalidate(cancelQuoteProvider(widget.id)),
        ),
      );
    } else {
      body = ListView(
        padding: const EdgeInsets.all(JSpace.s16),
        children: const [
          JSkeletonRow(),
          SizedBox(height: JSpace.s12),
          JSkeletonRow(),
          SizedBox(height: JSpace.s12),
          JSkeletonRow(),
        ],
      );
    }

    return PopScope(
      canPop: _step != _Step.refund && !_busy,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop && !_busy) _back();
      },
      child: Scaffold(
        body: SafeArea(
          bottom: false,
          child: Column(
            children: [
              JAppHeader.page(
                title: l10n.cancelTitle,
                cartLabel: l10n.cart,
                onBack: _busy ? () {} : (_step == _Step.done ? () => context.go(Routes.orders) : _back),
              ),
              Expanded(child: body),
              if (footer != null)
                Padding(
                  padding: EdgeInsets.fromLTRB(
                    JSpace.s16,
                    0,
                    JSpace.s16,
                    JSpace.s16 + MediaQuery.viewPaddingOf(context).bottom,
                  ),
                  child: footer,
                ),
            ],
          ),
        ),
      ),
    );
  }
}

class _Refund extends StatelessWidget {
  const _Refund({required this.quote, required this.to, required this.onTo});

  final CancelQuote quote;
  final RefundDestination to;
  final ValueChanged<RefundDestination>? onTo;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    String price(int h) => l10n.productPrice(formatHalalas(h));
    Widget row(String label, int h, {bool total = false}) {
      final style = total ? JText.labelM : JText.bodyM.copyWith(color: JColors.ink2);
      return Row(
        children: [
          Expanded(child: Text(label, style: style)),
          Text(price(h), style: style),
        ],
      );
    }

    return ListView(
      padding: const EdgeInsets.all(JSpace.s16),
      children: [
        Text(l10n.cancelRefundTitle, style: JText.h2),
        const SizedBox(height: JSpace.s4),
        Text(
          quote.refund == 0 ? l10n.cancelNothingToRefund : l10n.cancelRefundBody(price(quote.refund)),
          style: JText.bodyM.copyWith(color: JColors.ink2),
        ),
        const SizedBox(height: JSpace.s16),
        if (quote.refund > 0) ...[
          _Destination(
            title: l10n.cancelToWallet,
            body: l10n.cancelToWalletBody,
            selected: !quote.originalAllowed || to == RefundDestination.wallet,
            onTap: onTo == null ? null : () => onTo!(RefundDestination.wallet),
          ),
          if (quote.originalAllowed) ...[
            const SizedBox(height: JSpace.s12),
            _Destination(
              title: quote.cardLast4 == null ? l10n.cancelToOriginal : l10n.cancelToCard(quote.cardLast4!),
              body: l10n.cancelToCardBody,
              selected: to == RefundDestination.original,
              onTap: onTo == null ? null : () => onTo!(RefundDestination.original),
            ),
          ],
          const SizedBox(height: JSpace.s12),
        ],
        CartCard(
          gap: JSpace.s12,
          padding: JSpace.s16,
          children: [
            row(l10n.cancelItems, quote.items),
            row(l10n.cancelDelivery, quote.delivery),
            row(l10n.cancelFee, quote.fee),
            row(l10n.cancelRefundTotal, quote.refund, total: true),
          ],
        ),
      ],
    );
  }
}

class _Destination extends StatelessWidget {
  const _Destination({required this.title, required this.body, required this.selected, required this.onTap});

  final String title;
  final String body;
  final bool selected;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) => Semantics(
    button: true,
    selected: selected,
    child: GestureDetector(
      behavior: HitTestBehavior.opaque,
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.all(JSpace.s16),
        decoration: BoxDecoration(
          color: JColors.paper,
          borderRadius: BorderRadius.circular(JRadius.md),
          border: selected ? Border.all(color: JColors.ember, width: 2) : Border.all(color: JColors.line),
        ),
        child: Row(
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(title, style: JText.labelM),
                  const SizedBox(height: JSpace.s4),
                  Text(body, style: JText.bodyM.copyWith(color: JColors.ink2)),
                ],
              ),
            ),
            const SizedBox(width: JSpace.s12),
            JRadio(checked: selected, onTap: onTap),
          ],
        ),
      ),
    ),
  );
}

class _Done extends StatelessWidget {
  const _Done({required this.refund, required this.toWallet});

  final int refund;
  final bool toWallet;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final amount = l10n.productPrice(formatHalalas(refund));
    return Center(
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: JSpace.s24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              width: 88,
              height: 88,
              alignment: Alignment.center,
              decoration: const BoxDecoration(color: JColors.sand, shape: BoxShape.circle),
              child: const Icon(JIcons.checkCircleFill, size: 44, color: JColors.success),
            ),
            const SizedBox(height: JSpace.s20),
            Text(l10n.cancelDoneTitle, style: JText.h2, textAlign: TextAlign.center),
            const SizedBox(height: JSpace.s12),
            Text(
              refund == 0
                  ? l10n.cancelDoneNoRefund
                  : toWallet
                  ? l10n.cancelDoneWallet(amount)
                  : l10n.cancelDoneCard(amount),
              style: JText.bodyM.copyWith(color: JColors.ink2),
              textAlign: TextAlign.center,
            ),
          ],
        ),
      ),
    );
  }
}

String cancelReasonLabel(AppLocalizations l10n, CancelReason r) => switch (r) {
  CancelReason.changedMind => l10n.cancelReasonChangedMind,
  CancelReason.changeAddressOrTime => l10n.cancelReasonChangeAddress,
  CancelReason.betterPrice => l10n.cancelReasonBetterPrice,
  CancelReason.preparationDelay => l10n.cancelReasonDelay,
  CancelReason.other => l10n.cancelReasonOther,
};
