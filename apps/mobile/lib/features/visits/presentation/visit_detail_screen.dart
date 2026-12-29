import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/animals/animals_entry.dart';
import 'package:jazlah/features/animals/presentation/animals_widgets.dart';
import 'package:jazlah/features/catalog/presentation/catalog_widgets.dart';
import 'package:jazlah/features/checkout/data/order_repository.dart' show newIdempotencyKey;
import 'package:jazlah/features/payment/domain/payment_method.dart';
import 'package:jazlah/features/visits/domain/visit.dart';
import 'package:jazlah/features/visits/presentation/visit_pay.dart';
import 'package:jazlah/features/visits/presentation/visits_providers.dart';
import 'package:jazlah/features/visits/presentation/visits_widgets.dart';
import 'package:jazlah/l10n/app_localizations.dart';

/// «تفاصيل الحجز» (Figma 131-73341 and its states): the booking with the farm on a map, the call and Directions,
/// and the customer's `pay` and `cancel` (§2). Read again when the app comes back (a payment or a vendor cancel).
class VisitDetailScreen extends ConsumerStatefulWidget {
  const VisitDetailScreen({required this.id, super.key});

  final String id;

  @override
  ConsumerState<VisitDetailScreen> createState() => _VisitDetailScreenState();
}

enum _Busy { pay, cancel }

class _VisitDetailScreenState extends ConsumerState<VisitDetailScreen> {
  late final AppLifecycleListener _lifecycle;
  _Busy? _busy;
  String? _payMethod;
  String _payKey = newIdempotencyKey();

  @override
  void initState() {
    super.initState();
    _lifecycle = AppLifecycleListener(
      onResume: () {
        if (_busy == null) ref.invalidate(visitBookingProvider(widget.id));
      },
    );
  }

  @override
  void dispose() {
    _lifecycle.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final booking = ref.watch(visitBookingProvider(widget.id));
    final b = booking.value;
    final Widget body;
    final List<Widget> ctas;
    if (b != null) {
      body = ListView(padding: const EdgeInsets.all(JSpace.s16), children: _sections(context, b));
      ctas = _ctas(context, b);
    } else if (booking.hasError) {
      body = ListView(
        padding: const EdgeInsets.all(JSpace.s16),
        children: [VisitNote(kind: VisitNoteKind.danger, title: l10n.visitsDetailError, body: l10n.visitsErrorBody)],
      );
      ctas = [
        JButton(label: l10n.retry, expand: true, onPressed: () => ref.invalidate(visitBookingProvider(widget.id))),
      ];
    } else {
      body = ListView(
        padding: const EdgeInsets.all(JSpace.s16),
        children: [
          for (var i = 0; i < 3; i++) ...[if (i > 0) const SizedBox(height: JSpace.s12), const JSkeletonRow()],
        ],
      );
      ctas = [JButton(label: l10n.visitsCall, expand: true, onPressed: null)];
    }
    return Scaffold(
      body: SafeArea(
        child: Column(
          children: [
            JAppHeader.page(title: l10n.visitsDetailTitle, cartLabel: l10n.cart, onBack: () => popOrHome(context)),
            Expanded(child: body),
            if (ctas.isNotEmpty)
              Padding(
                padding: const EdgeInsets.fromLTRB(JSpace.s16, JSpace.s8, JSpace.s16, JSpace.s16),
                child: Column(mainAxisSize: MainAxisSize.min, spacing: JSpace.s8, children: ctas),
              ),
          ],
        ),
      ),
    );
  }

  bool _active(VisitBooking b) =>
      const {VisitStatus.pendingPayment, VisitStatus.booked, VisitStatus.checkedIn}.contains(b.status);

  List<Widget> _sections(BuildContext context, VisitBooking b) {
    final l10n = AppLocalizations.of(context);
    final lang = context.lang;
    const gap = SizedBox(height: JSpace.s12);
    final farm = b.farm;
    final phone = farm?.phone;
    final notes = _notes(context, b);
    return [
      JCard(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          spacing: JSpace.s12,
          children: [
            Row(
              children: [
                Expanded(child: Text(l10n.visitsNumber(b.number), style: JText.labelM)),
                VisitStatusPill(b.status),
              ],
            ),
            if (farm != null) VisitMap(farm: farm),
            Text(b.vendorName.of(lang), style: JText.labelM),
            if (farm?.address case final address?) Text(address, style: JText.bodyM.copyWith(color: JColors.ink2)),
            VisitRow(l10n.visitsDayLabel, visitDayText(context, b.date)),
            VisitRow(l10n.visitsTimeLabel, l10n.visitsTimeRiyadh(visitClock(l10n, b.start))),
            VisitRow(l10n.visitsVisitorsLabel, l10n.visitsVisitorCount(b.visitors)),
            VisitRow(l10n.visitsFeeLabel, b.feeHalalas == 0 ? l10n.visitsFree : visitPrice(l10n, b.feeHalalas)),
          ],
        ),
      ),
      for (final n in notes) ...[gap, n],
      if (b.animals.isNotEmpty) ...[
        gap,
        Text(l10n.menuAnimals, style: JText.h3),
        for (final a in b.animals) ...[
          gap,
          JCard(
            onTap: () async {
              await openAnimal(context, a.id);
              if (mounted) ref.invalidate(visitBookingProvider(widget.id)); // paid or cancelled there
            },
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              spacing: JSpace.s4,
              children: [
                // Both isolated, so «12-A» is not reversed in Arabic.
                Text(
                  l10n.animalName('\u2066${a.number}\u2069', '\u2066${a.tagNumber}\u2069'),
                  style: JText.labelM,
                ),
                VisitRow(l10n.animalPrice, visitPrice(l10n, a.agreedPriceHalalas)),
                Text(animalStatusLabel(context, a.status), style: JText.bodyM.copyWith(color: JColors.ink2)),
              ],
            ),
          ),
        ],
      ],
      // With the farm's phone the call is the main button and Directions sits here (Figma); without it,
      // Directions is the main button. Drawn off once the visit is lost.
      if (farm != null && (phone != null || !_active(b) || b.can(VisitAction.pay))) ...[
        gap,
        JButton(
          label: l10n.visitsOpenMaps,
          variant: JButtonVariant.secondary,
          expand: true,
          onPressed: _active(b) || b.status == VisitStatus.completed
              ? () => unawaited(openVisitDirections(context, ref, farm))
              : null,
        ),
      ],
    ];
  }

  List<Widget> _notes(BuildContext context, VisitBooking b) {
    final rule = _note(context, b);
    final text = b.status == VisitStatus.booked ? b.farm?.instructions?.of(context.lang) : null;
    return [
      if (text != null)
        VisitNote(kind: VisitNoteKind.info, title: AppLocalizations.of(context).visitsInstructionsTitle, body: text),
      ?rule,
    ];
  }

  Widget? _note(BuildContext context, VisitBooking b) {
    final l10n = AppLocalizations.of(context);
    final now = ref.read(visitsClockProvider)().toUtc();
    switch (b.status) {
      case VisitStatus.pendingPayment:
        final until = b.paymentExpiresAt;
        return VisitNote(
          kind: VisitNoteKind.warning,
          title: l10n.visitsPendingTitle,
          body: until == null ? null : l10n.visitsPendingBody(visitInstantText(context, until)),
        );
      case VisitStatus.booked:
        if (!b.can(VisitAction.cancel)) return null;
        // With arrival instructions the free-cancel line is the dialog's; the late-cancel warning still shows.
        final instructions = b.farm?.instructions != null;
        final until = b.freeCancelUntil;
        if (b.feeHalalas == 0 || until == null) {
          if (instructions) return null;
          return VisitNote(
            kind: VisitNoteKind.info,
            title: l10n.visitsFreeCancelTitle,
            body: l10n.visitsCancelAnyTimeBody,
          );
        }
        if (now.isAfter(until)) {
          return VisitNote(
            kind: VisitNoteKind.warning,
            title: l10n.visitsLateCancelTitle,
            body: l10n.visitsLateCancelBody,
          );
        }
        return instructions
            ? null
            : VisitNote(
                kind: VisitNoteKind.info,
                title: l10n.visitsFreeCancelTitle,
                body: l10n.visitsFreeCancelBody(visitInstantText(context, until)),
              );
      case VisitStatus.checkedIn || VisitStatus.completed:
        return VisitNote(
          kind: VisitNoteKind.success,
          title: b.status == VisitStatus.checkedIn ? l10n.visitsStatusCheckedIn : l10n.visitsDoneTitle,
          body: b.feeCreditHalalas > 0 ? l10n.visitsCreditBody(visitPrice(l10n, b.feeCreditHalalas)) : null,
        );
      case VisitStatus.cancelled:
        final refund = b.refundHalalas ?? 0;
        final amount = visitPrice(l10n, refund);
        // A late capture of an unpaid booking is refunded too (§4.2): the line follows the amount owed.
        final money = refund == 0 && (b.feeHalalas == 0 || b.paidWith == null)
            ? null
            : refund == 0
            ? l10n.visitsNoRefund
            : b.refundStatus == 'pending'
            ? l10n.visitsRefundPending(amount)
            : b.paidWith == PaymentMethodCode.wallet
            ? l10n.visitsRefundedWallet(amount)
            : l10n.visitsRefundedCard(amount);
        final byVendor = b.cancelledBy == 'vendor';
        final reason = byVendor ? b.cancelReason : null;
        final body = [?reason, ?money].join('\n');
        return VisitNote(
          kind: VisitNoteKind.danger,
          title: byVendor ? l10n.visitsCancelledByVendorTitle : l10n.visitsCancelledTitle,
          body: body.isEmpty ? null : body,
        );
      case VisitStatus.noShow:
        return VisitNote(
          kind: VisitNoteKind.danger,
          title: l10n.visitsNoShowTitle,
          body: b.feeHalalas > 0 && b.paidWith != null ? l10n.visitsNoRefund : null,
        );
      case VisitStatus.expired:
        final refund = b.refundHalalas ?? 0;
        return VisitNote(
          kind: VisitNoteKind.danger,
          title: l10n.visitsStatusExpired,
          body: [
            l10n.visitsExpiredBody,
            if (refund > 0)
              b.refundStatus == 'pending'
                  ? l10n.visitsRefundPending(visitPrice(l10n, refund))
                  : l10n.visitsRefundedCard(visitPrice(l10n, refund)),
          ].join('\n'),
        );
      case VisitStatus.unknown:
        return null;
    }
  }

  List<Widget> _ctas(BuildContext context, VisitBooking b) {
    final l10n = AppLocalizations.of(context);
    final farm = b.farm;
    final phone = farm?.phone;
    final idle = _busy == null;
    return [
      if (b.can(VisitAction.pay))
        JButton(
          label: l10n.visitsPayNow(visitPrice(l10n, b.feeHalalas)),
          expand: true,
          loading: _busy == _Busy.pay,
          onPressed: idle ? () => unawaited(_pay(b)) : null,
        )
      else if (phone != null && _active(b))
        JButton(label: l10n.visitsCall, expand: true, onPressed: () => unawaited(callVisitFarm(context, ref, phone)))
      else if (farm != null && _active(b))
        JButton(
          label: l10n.visitsOpenMaps,
          expand: true,
          onPressed: () => unawaited(openVisitDirections(context, ref, farm)),
        )
      else if (b.status == VisitStatus.expired)
        JButton(label: l10n.visitsBookAgain, expand: true, onPressed: () => context.push(Routes.visitBook(b.vendorId)))
      else if (b.status == VisitStatus.cancelled)
        // Figma «ملغاة»: the call, drawn off.
        JButton(label: l10n.visitsCall, expand: true, onPressed: null),
      if (b.can(VisitAction.cancel))
        JButton(
          label: l10n.visitsCancel,
          variant: JButtonVariant.secondary,
          expand: true,
          loading: _busy == _Busy.cancel,
          onPressed: idle ? () => unawaited(_cancel(b)) : null,
        ),
    ];
  }

  Future<void> _run(_Busy what, Future<void> Function() call) async {
    if (_busy != null) return;
    setState(() => _busy = what);
    final container = ProviderScope.containerOf(context, listen: false);
    try {
      await call();
    } on Object catch (e) {
      if (mounted) showJToast(context, message: visitErrorText(context, e), kind: JToastKind.error);
    } finally {
      invalidateVisitReads(container, widget.id);
      if (mounted) setState(() => _busy = null);
    }
  }

  Future<void> _pay(VisitBooking b) async {
    final method = await pickVisitMethod(context, b.feeHalalas);
    if (method == null || !mounted) return;
    // The same method replays the open attempt (§5.2); another one is a new key.
    if (method != _payMethod) {
      _payMethod = method;
      _payKey = newIdempotencyKey();
    }
    await _run(_Busy.pay, () async {
      final repo = ref.read(visitsRepositoryProvider);
      try {
        final r = await repo.pay(
          b.id,
          method: method,
          idempotencyKey: _payKey,
          locale: Localizations.localeOf(context).languageCode,
        );
        // A page was opened: its attempt is spent, so the next tap starts a new one (#959).
        if (r.next != null) _payMethod = null;
        if (mounted) await finishVisitPayment(context, ref, repo, r);
      } on Object catch (e) {
        final code = ApiError.from(e).code;
        if (code != ApiError.network && code != ApiError.unknown) _payMethod = null;
        rethrow;
      }
    });
  }

  Future<void> _cancel(VisitBooking b) async {
    final l10n = AppLocalizations.of(context);
    final fee = visitPrice(l10n, b.feeHalalas);
    final until = b.freeCancelUntil;
    final body = b.status == VisitStatus.pendingPayment
        ? l10n.visitsCancelUnpaid
        : b.feeHalalas == 0 || b.paidWith == null
        ? l10n.visitsCancelFree
        : until != null && ref.read(visitsClockProvider)().toUtc().isAfter(until)
        ? l10n.visitsCancelNoRefund(fee)
        : b.paidWith == PaymentMethodCode.wallet
        ? l10n.visitsCancelRefundWallet(fee)
        : l10n.visitsCancelRefundCard(fee);
    final ok = await showJDialog(
      context,
      title: l10n.visitsCancelSheetTitle,
      body: body,
      confirmLabel: l10n.visitsCancelConfirm,
      cancelLabel: l10n.visitsCancelKeep,
      type: JDialogType.destructive,
    );
    if (ok != true || !mounted) return;
    await _run(_Busy.cancel, () async {
      await ref.read(visitsRepositoryProvider).cancel(b.id);
      if (mounted) showJToast(context, message: l10n.visitsCancelledTitle);
    });
  }
}
