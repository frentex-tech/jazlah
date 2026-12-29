import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/checkout/data/order_repository.dart' show newIdempotencyKey;
import 'package:jazlah/features/checkout/domain/fulfilment.dart';
import 'package:jazlah/features/checkout/presentation/checkout_widgets.dart' show DayStrip;
import 'package:jazlah/features/visits/domain/visit.dart';
import 'package:jazlah/features/visits/presentation/visit_pay.dart';
import 'package:jazlah/features/visits/presentation/visits_providers.dart';
import 'package:jazlah/features/visits/presentation/visits_widgets.dart';
import 'package:jazlah/l10n/app_localizations.dart';

/// «حجز زيارة» (Figma 131-72999 and its states): a farm's day, time and visitors, then the fee (§5.2). A booked
/// visit opens its detail.
class VisitBookingScreen extends ConsumerStatefulWidget {
  const VisitBookingScreen({required this.vendorId, super.key});

  final String vendorId;

  @override
  ConsumerState<VisitBookingScreen> createState() => _VisitBookingScreenState();
}

class _VisitBookingScreenState extends ConsumerState<VisitBookingScreen> {
  String? _date;
  String? _start;
  int _visitors = 1;
  var _busy = false;

  /// One key per choice (vendor, day, time, visitors, method): a retry after a lost answer books once (D9).
  (String, String, int, String?)? _keyFor;
  String _key = newIdempotencyKey();

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final slots = ref.watch(visitSlotsProvider(widget.vendorId));
    final vendor = ref.watch(visitVendorProvider(widget.vendorId)).value;
    final s = slots.value;
    final Widget body;
    Widget? cta;
    if (s != null) {
      if (!s.days.any((d) => d.open)) {
        body = Center(
          child: JEmptyState(
            kind: JEmptyStateKind.visits,
            title: l10n.visitsSlotsEmptyTitle,
            body: l10n.visitsSlotsEmptyBody,
            actionLabel: l10n.visitsBrowseFarms,
            onAction: () => context.canPop() ? context.pop() : context.go(Routes.visits),
          ),
        );
      } else {
        body = _form(context, s, vendor);
        cta = JButton(
          label: l10n.visitsConfirm,
          expand: true,
          loading: _busy,
          onPressed: !_busy && _ready(s) != null ? () => unawaited(_book(s)) : null,
        );
      }
    } else if (slots.hasError) {
      body = ListView(
        padding: const EdgeInsets.all(JSpace.s16),
        children: [VisitNote(kind: VisitNoteKind.danger, title: l10n.visitsSlotsError, body: l10n.visitsErrorBody)],
      );
      cta = JButton(
        label: l10n.retry,
        expand: true,
        onPressed: () => ref.invalidate(visitSlotsProvider(widget.vendorId)),
      );
    } else {
      body = ListView(
        padding: const EdgeInsets.all(JSpace.s16),
        children: [
          for (var i = 0; i < 3; i++) ...[if (i > 0) const SizedBox(height: JSpace.s12), const JSkeletonRow()],
        ],
      );
      cta = JButton(label: l10n.visitsConfirm, expand: true, onPressed: null);
    }
    return Scaffold(
      body: SafeArea(
        child: Column(
          children: [
            JAppHeader.page(title: l10n.visitsBookTitle, cartLabel: l10n.cart, onBack: () => popOrHome(context)),
            Expanded(child: body),
            if (cta != null)
              Padding(padding: const EdgeInsets.fromLTRB(JSpace.s16, JSpace.s8, JSpace.s16, JSpace.s16), child: cta),
          ],
        ),
      ),
    );
  }

  /// The chosen day: the first open one until another is tapped.
  String? _dateOf(VisitSlots s) => _date ?? s.days.where((d) => d.open).firstOrNull?.date;

  /// The chosen day and slot, when the visitors fit.
  (VisitSlotDay, VisitSlot)? _ready(VisitSlots s) {
    final date = _dateOf(s);
    final day = s.days.where((d) => d.date == date).firstOrNull;
    final slot = day?.slots.where((x) => x.start == _start && x.fits(_visitors)).firstOrNull;
    return day == null || slot == null ? null : (day, slot);
  }

  Widget _form(BuildContext context, VisitSlots s, VisitVendor? vendor) {
    final l10n = AppLocalizations.of(context);
    const gap = SizedBox(height: JSpace.s12);
    final date = _dateOf(s);
    final shown = s.days.firstWhere((d) => d.date == date);
    final slot = shown.slots.where((x) => x.start == _start).firstOrNull;
    final max = slot == null ? s.maxVisitorsPerBooking : slot.remaining.clamp(1, s.maxVisitorsPerBooking);
    final fee = s.visitFeeHalalas;
    return ListView(
      padding: const EdgeInsets.all(JSpace.s16),
      children: [
        if (vendor != null) ...[VisitFarmCard(vendor: vendor), const SizedBox(height: JSpace.s16)],
        Text(l10n.visitsDay, style: JText.labelM),
        gap,
        DayStrip(
          days: [
            for (final d in s.days)
              CheckoutDay(
                date: d.date,
                available: d.open,
                reason: d.open ? null : (d.full ? DayReason.full : DayReason.closed),
              ),
          ],
          selected: date,
          onTap: (tapped) => setState(() {
            if (tapped == date) return;
            _date = tapped;
            _start = null;
          }),
        ),
        if (!shown.closed && shown.slots.isNotEmpty) ...[
          const SizedBox(height: JSpace.s16),
          Text(l10n.visitsTime, style: JText.labelM),
          gap,
          Wrap(
            spacing: JSpace.s8,
            runSpacing: JSpace.s8,
            children: [
              for (final x in shown.slots)
                JChip(
                  label: visitClock(l10n, x.start),
                  selected: x.start == _start,
                  onTap: x.fits(_visitors)
                      ? () => setState(() => _start = x.start)
                      : null,
                ),
            ],
          ),
        ],
        const SizedBox(height: JSpace.s16),
        Row(
          children: [
            Expanded(child: Text(l10n.visitsVisitors, style: JText.labelM)),
            JStepper(
              value: _visitors,
              max: max,
              decreaseLabel: l10n.visitsVisitorsDecrease,
              increaseLabel: l10n.visitsVisitorsIncrease,
              onChanged: _busy ? null : (v) => setState(() => _visitors = v),
            ),
          ],
        ),
        const SizedBox(height: JSpace.s16),
        if (!shown.open)
          VisitNote(
            kind: VisitNoteKind.warning,
            title: shown.full ? l10n.visitsDayFullTitle : l10n.visitsDayClosedTitle,
            body: l10n.visitsPickOtherDay,
          )
        else if (fee == 0)
          VisitNote(kind: VisitNoteKind.info, title: l10n.visitsFreeTitle, body: l10n.visitsFreeBody)
        else
          VisitNote(
            kind: VisitNoteKind.info,
            title: l10n.visitsFeeAmount(visitPrice(l10n, fee)),
            body: s.feeCreditAvailable ? l10n.visitsFeeCreditBody : l10n.visitsFeePaidOnBooking,
          ),
      ],
    );
  }

  Future<void> _book(VisitSlots s) async {
    final ready = _ready(s);
    if (ready == null) return;
    final (day, slot) = ready;
    String? method;
    if (s.visitFeeHalalas > 0) {
      method = await pickVisitMethod(context, s.visitFeeHalalas);
      if (method == null || !mounted) return;
    }
    final choice = (day.date, slot.start, _visitors, method);
    if (_keyFor != choice) {
      _keyFor = choice;
      _key = newIdempotencyKey();
    }
    setState(() => _busy = true);
    final repo = ref.read(visitsRepositoryProvider);
    final container = ProviderScope.containerOf(context, listen: false);
    try {
      final r = await repo.book(
        vendorId: widget.vendorId,
        date: day.date,
        start: slot.start,
        visitors: _visitors,
        method: method,
        idempotencyKey: _key,
        locale: Localizations.localeOf(context).languageCode,
      );
      if (!mounted) return;
      final b = await finishVisitPayment(context, ref, repo, r);
      invalidateVisitReads(container, b.id);
      if (!mounted) return;
      if (b.status == VisitStatus.booked) {
        showJToast(context, message: AppLocalizations.of(context).visitsBooked);
      }
      context.pushReplacement(Routes.visit(b.id));
    } on Object catch (e) {
      if (!mounted) return;
      final err = ApiError.from(e);
      // A refusal is final for this choice; a lost answer keeps the key, so the retry books once.
      if (err.code != ApiError.network && err.code != ApiError.unknown) _keyFor = null;
      if (err.code case 'SLOT_FULL' || 'VISIT_SLOT_NOT_AVAILABLE') {
        _start = null;
        container.invalidate(visitSlotsProvider(widget.vendorId));
      }
      showJToast(context, message: visitErrorText(context, e), kind: JToastKind.error);
      // D9: the booking already made for this time opens instead.
      final existing = err.code == 'VISIT_ALREADY_BOOKED' ? visitErrorDetail(err, 'bookingId') : null;
      if (existing is String) context.pushReplacement(Routes.visit(existing));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }
}
