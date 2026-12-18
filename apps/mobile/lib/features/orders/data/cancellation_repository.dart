import 'package:flutter/foundation.dart';
import 'package:jazlah/core/errors/api_error.dart';

/// Why the customer cancels (Figma 135-64828); `reason` of the cancel request.
enum CancelReason {
  changedMind('changed_mind'),
  changeAddressOrTime('change_address_or_time'),
  betterPrice('better_price'),
  preparationDelay('preparation_delay'),
  other('other');

  const CancelReason(this.code);

  final String code;
}

/// Where the paid amount goes back (Figma 135-64871): the Jazlah wallet at once, or the card it was paid with.
enum RefundDestination {
  wallet('wallet'),
  original('original');

  const RefundDestination(this.code);

  final String code;
}

/// What cancelling gives back, before confirming.
@immutable
class CancelQuote {
  const CancelQuote({
    required this.items,
    required this.delivery,
    required this.fee,
    required this.refund,
    required this.originalAllowed,
    this.cardLast4,
  });

  /// The products and the delivery fee paid, the cancellation fee taken, and what comes back (halalas).
  final int items;
  final int delivery;
  final int fee;
  final int refund;

  /// Whether the refund may go back to the card (a gateway payment); otherwise only to the wallet.
  final bool originalAllowed;
  final String? cardLast4;
}

/// CAN-API-1's customer cancellation (#516): the API's in real builds (`ApiOrderRepository`), the mock order
/// server's with `USE_MOCKS`. Orders say `canCancel` once the route is built.
abstract interface class CancellationRepository {
  Future<CancelQuote> quote(String orderId);

  /// Cancels; throws `CANCEL_NOT_ALLOWED` once preparing has started. Retrying with the same [idempotencyKey]
  /// cancels once.
  Future<void> cancel(
    String orderId, {
    required CancelReason reason,
    required RefundDestination to,
    String? note,
    String? idempotencyKey,
  });
}

/// For an order repository without cancellation (a test fake).
class PendingCancellationRepository implements CancellationRepository {
  const PendingCancellationRepository();

  static const _pending = ApiError(code: 'NOT_IMPLEMENTED');

  @override
  Future<CancelQuote> quote(String orderId) => Future.error(_pending);

  @override
  Future<void> cancel(
    String orderId, {
    required CancelReason reason,
    required RefundDestination to,
    String? note,
    String? idempotencyKey,
  }) => Future.error(_pending);
}
