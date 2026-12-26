import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_riverpod/misc.dart';

import 'package:jazlah/core/realtime/rt_socket_provider.dart';
import 'package:jazlah/features/checkout/data/order_repository.dart';
import 'package:jazlah/features/checkout/domain/order.dart';
import 'package:jazlah/features/checkout/presentation/checkout_providers.dart';
import 'package:jazlah/features/orders/data/cancellation_repository.dart';
import 'package:jazlah/features/orders/data/order_socket.dart';
import 'package:jazlah/features/orders/data/orders_repository.dart';

/// The customer's orders on the API (ORD-API-3); the mock order server's with USE_MOCKS.
final ordersRepositoryProvider = Provider<OrdersRepository>(
  (ref) => ref.watch(orderRepositoryProvider) as OrdersRepository, // both the API and the mock serve the list
);

/// The realtime orders port (ORD-API-3): the mock's events in mock builds; in real
/// builds the session's shared socket (`rtSocketProvider`) — a guest or a signed-out device
/// connects to nothing, and a sign-out or an account switch disposes the socket with
/// the provider (no listener of the old identity survives). Notifications are hints:
/// every consumer re-reads through its own authorized routes, and a reconnect or an
/// app resume re-reads everything (the stream's null hint).
final orderRealtimeProvider = Provider<OrderRealtime?>((ref) {
  final orders = ref.watch(orderRepositoryProvider);
  if (orders is MockOrderRepository) return orders;
  final socket = ref.watch(rtSocketProvider);
  return socket == null ? null : OrderSocket(socket);
});

/// "Now", for «اليوم» on the order cards (a seam for tests).
final ordersClockProvider = Provider<DateTime Function()>((ref) => DateTime.now);

final FutureProviderFamily<List<Order>, OrderScope?> ordersProvider = FutureProvider.autoDispose
    .family<List<Order>, OrderScope?>((ref, scope) {
      // Any order.updated (a status changed on the dashboard, a payment settled) re-reads the list.
      final events = ref.watch(orderRealtimeProvider)?.orderUpdated().listen((_) => ref.invalidateSelf());
      if (events != null) ref.onDispose(events.cancel);
      return ref.watch(ordersRepositoryProvider).list(scope: scope);
    }, retry: (_, _) => null);

final FutureProviderFamily<OrderDetail, String> orderDetailProvider = FutureProvider.autoDispose
    .family<OrderDetail, String>((ref, id) {
      return ref.watch(ordersRepositoryProvider).detail(id);
    }, retry: (_, _) => null);

/// Customer cancellation (CAN-API-1): the order repository's, the API's or the mock order server's.
final cancellationRepositoryProvider = Provider<CancellationRepository>((ref) {
  final orders = ref.watch(orderRepositoryProvider);
  return orders is CancellationRepository ? orders as CancellationRepository : const PendingCancellationRepository();
});

final FutureProviderFamily<CancelQuote, String> cancelQuoteProvider = FutureProvider.autoDispose
    .family<CancelQuote, String>(
      (ref, id) => ref.watch(cancellationRepositoryProvider).quote(id),
      retry: (_, _) => null,
    );
