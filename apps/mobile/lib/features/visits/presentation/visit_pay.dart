import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/errors/error_text.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/payment/data/payment_gateway.dart';
import 'package:jazlah/features/payment/domain/payment_method.dart';
import 'package:jazlah/features/payment/presentation/payment_providers.dart';
import 'package:jazlah/features/payment/presentation/payment_widgets.dart';
import 'package:jazlah/features/visits/data/visits_repository.dart';
import 'package:jazlah/features/visits/domain/visit.dart';
import 'package:jazlah/features/visits/presentation/visits_widgets.dart';
import 'package:jazlah/features/wallet/presentation/wallet_providers.dart';
import 'package:jazlah/l10n/app_localizations.dart';

/// The fee's method (§4.1): the gateway's online methods, and the wallet for the whole fee while `wallet` is on
/// (D8, never a part). Null when the sheet is closed.
Future<String?> pickVisitMethod(BuildContext context, int fee) => showJBottomSheet<String>(
  context,
  title: AppLocalizations.of(context).visitsPayTitle,
  builder: (_) => _PaySheet(fee: fee),
);

class _PaySheet extends ConsumerStatefulWidget {
  const _PaySheet({required this.fee});

  final int fee;

  @override
  ConsumerState<_PaySheet> createState() => _PaySheetState();
}

class _PaySheetState extends ConsumerState<_PaySheet> {
  String? _method;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final balance = ref.watch(featureOnProvider(Feature.wallet)) ? ref.watch(walletBalanceProvider).value : null;
    final methods = ref
        .watch(paymentMethodsProvider(null))
        .whenData(
          (m) => PaymentMethods(
            options: [
              for (final o in m.options)
                if (o.method == PaymentMethodCode.mada || o.method == PaymentMethodCode.card) o,
              if (balance != null)
                PaymentMethodOption(
                  method: PaymentMethodCode.wallet,
                  available: balance >= widget.fee,
                  reason: balance >= widget.fee ? null : PaymentMethodReason.walletInsufficient,
                ),
            ],
          ),
        );
    final chosen = chosenMethod(methods.value?.options ?? const [], _method);
    return Padding(
      padding: const EdgeInsets.all(JSpace.s16),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          PaymentMethodsCard(
            methods: methods,
            chosen: chosen,
            frozen: false,
            onChoose: (m) => setState(() => _method = m),
            onRetry: () => ref.invalidate(paymentMethodsProvider(null)),
          ),
          const SizedBox(height: JSpace.s16),
          JButton(
            label: l10n.visitsPay(visitPrice(l10n, widget.fee)),
            expand: true,
            onPressed: chosen == null ? null : () => Navigator.of(context).pop(chosen.method),
          ),
        ],
      ),
    );
  }
}

/// Opens the hosted page of [r] when there is one, then reads the booking until it is no longer
/// `pending_payment` (every 2 s, 30 times; once when the page was closed without paying).
Future<VisitBooking> finishVisitPayment(
  BuildContext context,
  WidgetRef ref,
  VisitsRepository repo,
  VisitPayResult r, {
  Duration every = const Duration(seconds: 2),
}) async {
  var b = r.booking;
  final next = r.next;
  if (next == null || !context.mounted) return b;
  final result = await ref.read(paymentGatewayProvider).startPayment(context, next);
  final reads = result == GatewayResult.cancelled ? 1 : 30;
  for (var i = 0; i < reads && b.status == VisitStatus.pendingPayment && context.mounted; i++) {
    if (i > 0) await Future<void>.delayed(every);
    try {
      b = await repo.booking(b.id);
    } on Object {
      return b;
    }
  }
  return b;
}

/// The toast text for a refused booking, payment or cancel (visits.md §10).
String visitErrorText(BuildContext context, Object e) {
  final l10n = AppLocalizations.of(context);
  final err = ApiError.from(e);
  return switch (err.code) {
    'SLOT_FULL' => l10n.visitsErrSlotFull,
    'VISIT_ALREADY_BOOKED' => l10n.visitsErrAlreadyBooked,
    'VISIT_SLOT_NOT_AVAILABLE' => l10n.visitsErrSlotUnavailable,
    'VISIT_VISITORS_LIMIT' => l10n.visitsErrVisitorsLimit((visitErrorDetail(err, 'max') as num?)?.toInt() ?? 10),
    'VISIT_ACTION_NOT_ALLOWED' => l10n.visitsErrActionNotAllowed,
    _ => errorText(context, e),
  };
}

/// A value of the refusal's `details` object.
Object? visitErrorDetail(ApiError e, String key) => switch (e.details) {
  final Map<Object?, Object?> d => d[key],
  _ => null,
};
