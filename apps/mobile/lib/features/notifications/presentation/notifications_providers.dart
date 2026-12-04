import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_riverpod/misc.dart' show FutureProviderFamily;
import 'package:jazla_api/jazla_api.dart';
import 'package:jazlah/app/providers.dart';
import 'package:jazlah/features/auth/presentation/session_controller.dart';
import 'package:jazlah/features/notifications/data/device_token_source.dart';
import 'package:jazlah/features/notifications/data/notifications_repository.dart';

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
final FutureProviderFamily<NotificationPageDto, String?> notificationPageProvider = FutureProvider.autoDispose
    .family<NotificationPageDto, String?>((ref, cursor) {
      final session = ref.watch(sessionProvider);
      ref.watch(accountDataClearedProvider);
      if (session != SessionStatus.signedIn) return NotificationPageDto(items: [], nextCursor: null);
      return ref.watch(notificationsRepositoryProvider).list(cursor: cursor);
    }, retry: (_, _) => null);
final unreadNotificationsProvider = FutureProvider<int>((ref) {
  final session = ref.watch(sessionProvider);
  ref.watch(accountDataClearedProvider);
  if (session != SessionStatus.signedIn) return 0;
  return ref.watch(notificationsRepositoryProvider).unreadCount();
}, retry: (_, _) => null);
