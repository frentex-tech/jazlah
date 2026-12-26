import 'package:jazlah/core/realtime/rt_socket.dart';
import 'package:jazlah/features/orders/data/orders_repository.dart';

/// The real [OrderRealtime] (ORD-API-3) on the session's shared [RtSocket].
///
/// The stream is hints, never order data: `order.updated` arrives as the order's id, and every (re)connect pushes
/// `null` (re-read everything you show). While [live] is false the screens poll as the fallback.
class OrderSocket implements OrderRealtime {
  OrderSocket(this._socket);

  final RtSocket _socket;

  @override
  bool get live => _socket.live;

  /// Whether the session's socket ended.
  bool get isDisposed => _socket.isDisposed;

  @override
  Stream<String?> orderUpdated() => _socket.events
      .where((e) => e.name == null || (e.name == 'order.updated' && _orderId(e.data) != null))
      .map((e) => e.name == null ? null : _orderId(e.data));

  static String? _orderId(Object? data) => switch (data) {
    {'orderId': final String id} => id,
    _ => null,
  };
}
