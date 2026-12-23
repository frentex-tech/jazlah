import 'package:flutter_riverpod/flutter_riverpod.dart';

/// The day, slot and cut chosen on «يوم الذبح» (contract §3.2), for the product page and checkout (§4.4 `slotId`).
class AdhaSelection {
  const AdhaSelection({
    required this.vendorId,
    required this.date,
    required this.slotId,
    required this.slotStart,
    required this.slotEnd,
    this.productId,
    this.cutId,
  });

  final String vendorId;
  final String? productId;

  /// Riyadh `yyyy-MM-dd`.
  final String date;
  final String slotId;

  /// Riyadh `HH:mm`.
  final String slotStart;
  final String slotEnd;

  /// Null when the day lists no cuts.
  final String? cutId;

  /// Whether it was chosen for [productId] of [vendorId] (a vendor-wide choice fits every product of it).
  bool fits(String vendorId, String productId) =>
      this.vendorId == vendorId && (this.productId == null || this.productId == productId);
}

/// The last Adha choice; kept alive (not autoDispose) so checkout reads it after the day screen closes.
final adhaSelectionProvider = NotifierProvider<AdhaSelectionController, AdhaSelection?>(AdhaSelectionController.new);

class AdhaSelectionController extends Notifier<AdhaSelection?> {
  @override
  AdhaSelection? build() => null;

  // ignore: use_setters_to_change_properties, read as an action by the day screen.
  void set(AdhaSelection? value) => state = value;
}

/// The clock of the phase text (a seam for tests).
final adhaClockProvider = Provider<DateTime Function()>((ref) => DateTime.now);
