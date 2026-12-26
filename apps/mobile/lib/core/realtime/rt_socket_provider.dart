import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:jazlah/app/providers.dart';
import 'package:jazlah/core/realtime/rt_socket.dart';
import 'package:jazlah/features/auth/presentation/session_controller.dart';

/// Whether the app is in the background now; set by `JazlahApp`.
final appPausedProvider = NotifierProvider<AppPaused, bool>(AppPaused.new);

class AppPaused extends Notifier<bool> {
  @override
  bool build() => false;

  // A setter would read as a plain field; this one is an event of the app's lifecycle.
  // ignore: use_setters_to_change_properties
  void set({required bool paused}) => state = paused;
}

/// The session's one socket, shared by the orders and the chat: null for a guest or a signed-out device; a sign-out
/// or an account switch disposes it, so no listener of the old identity survives. `JazlahApp` closes it in the
/// background and reopens it on resume.
final rtSocketProvider = Provider<RtSocket?>((ref) {
  if (ref.watch(sessionProvider) != SessionStatus.signedIn) return null;
  final socket = RtSocket(
    ref.watch(envProvider).apiBaseUrl,
    () => ref.read(tokenStorageProvider).read(),
    renew: () => ref.read(apiProvider).getCustomerNotificationsApi().customerUnreadNotificationCount(),
  );
  ref.onDispose(socket.dispose);
  // The customer left while the app was starting: no socket in the background, as in `JazlahApp`.
  if (ref.read(appPausedProvider)) socket.pause();
  return socket;
});
