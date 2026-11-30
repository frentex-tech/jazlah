import 'package:jazlah/features/checkout/domain/order.dart';

/// `scope` of the customer order list: current (open) or past (done). Null asks for both («الكل»).
enum OrderScope { current, past }

/// The customer order routes of ORD-API-3.
abstract interface class OrdersRepository {
  /// `GET /v1/customer/orders?scope=`, newest first.
  Future<List<Order>> list({OrderScope? scope});

  /// `GET /v1/customer/orders/:id`. Throws NOT_FOUND for an order of another account.
  Future<OrderDetail> detail(String id);
}

/// The realtime port (ORD-API-3's `order.updated` to the `user:{id}` room): the id of a
/// changed order, or null on a reconnect or a resume — re-read everything shown.
/// Id only on purpose (lead review M10): the order is then read again, whatever the
/// event payload becomes. The socket (`OrderSocket`) serves the real build; the mock
/// serves the mock builds, so nothing invents a connection in either.
// ignore: one_member_abstracts, the seam between the socket and the USE_MOCKS events.
abstract interface class OrderRealtime {
  Stream<String?> orderUpdated();

  /// Whether live delivery works right now: a screen polls as its bounded fallback
  /// while it does not, instead of stacking the poll on the events.
  bool get live;
}
