import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:jazlah/app/providers.dart';
import 'package:jazlah/core/realtime/rt_socket.dart';
import 'package:jazlah/features/auth/presentation/session_controller.dart';

/// The session's one socket, shared by the orders and the chat: null for a guest or a signed-out device; a sign-out
/// or an account switch disposes it, so no listener of the old identity survives. `JazlahApp` closes it in the
/// background and reopens it on resume.
final rtSocketProvider = Provider<RtSocket?>((ref) {
  if (ref.watch(sessionProvider) != SessionStatus.signedIn) return null;
  final socket = RtSocket(ref.watch(envProvider).apiBaseUrl, () => ref.read(tokenStorageProvider).read());
  ref.onDispose(socket.dispose);
  return socket;
});
