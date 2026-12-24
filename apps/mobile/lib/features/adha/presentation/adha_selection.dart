import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:jazlah/app/providers.dart';
import 'package:jazlah/features/cart/domain/cart.dart';
import 'package:jazlah/features/cart/presentation/cart_providers.dart';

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

  /// Whether it was chosen for [cart]: its store, and its product when [productId] is set.
  bool fitsCart(Cart cart) =>
      cart.vendorId == vendorId && (productId == null || cart.lines.any((l) => l.item.productId == productId));
}

/// The last Adha choice; kept alive (not autoDispose) so checkout reads it after the day screen closes. Dropped on
/// sign-out, and when the cart empties (an order placed, «تفريغ») or is replaced by lines it was not chosen for.
final adhaSelectionProvider = NotifierProvider<AdhaSelectionController, AdhaSelection?>(AdhaSelectionController.new);

class AdhaSelectionController extends Notifier<AdhaSelection?> {
  @override
  AdhaSelection? build() {
    ref
      ..watch(accountDataClearedProvider)
      ..listen(cartProvider, (before, next) {
        final was = before?.value;
        final now = next.value;
        final s = state;
        if (s == null || was == null || now == null || was.lines.isEmpty) return;
        final kept = now.lines.any((l) => was.lines.any((w) => w.id == l.id));
        if (!kept && !s.fitsCart(now)) state = null;
      });
    return null;
  }

  // ignore: use_setters_to_change_properties, read as an action by the day screen.
  void set(AdhaSelection? value) => state = value;
}

/// The clock of the phase text (a seam for tests).
final adhaClockProvider = Provider<DateTime Function()>((ref) => DateTime.now);
