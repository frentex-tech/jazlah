import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_riverpod/misc.dart' show FutureProviderFamily;
import 'package:jazlah/app/providers.dart';
import 'package:jazlah/features/auth/presentation/session_controller.dart';
import 'package:jazlah/features/notifications/data/device_token_source.dart';
import 'package:jazlah/features/notifications/data/notifications_repository.dart';
import 'package:jazlah/features/notifications/domain/app_notification.dart';

final notificationsRepositoryProvider = Provider<NotificationsRepository>(
  (ref) => ApiNotificationsRepository(ref.watch(apiProvider)),
);
final pushTapsProvider = Provider<Stream<Map<String, dynamic>>>((ref) => const Stream.empty());
final deviceTokenSourceProvider = Provider<DeviceTokenSource>((ref) => NoopDeviceTokenSource());
final deviceRegistrationProvider = Provider<DeviceRegistration>((ref) {
  final registration = DeviceRegistration(
    ref.watch(deviceTokenSourceProvider),
    ref.watch(notificationsRepositoryProvider),
    ref.watch(prefsProvider),
  );
  ref.onDispose(registration.dispose);
  return registration;
});
final FutureProviderFamily<NotificationsPage, String?> notificationPageProvider = FutureProvider.autoDispose
    .family<NotificationsPage, String?>((ref, cursor) {
      final session = ref.watch(sessionProvider);
      ref.watch(accountDataClearedProvider);
      if (session != SessionStatus.signedIn) return (items: const <AppNotification>[], nextCursor: null);
      return ref.watch(notificationsRepositoryProvider).list(cursor: cursor);
    }, retry: (_, _) => null);
final unreadNotificationsProvider = FutureProvider<int>((ref) {
  final session = ref.watch(sessionProvider);
  ref.watch(accountDataClearedProvider);
  if (session != SessionStatus.signedIn) return 0;
  return ref.watch(notificationsRepositoryProvider).unreadCount();
}, retry: (_, _) => null);
