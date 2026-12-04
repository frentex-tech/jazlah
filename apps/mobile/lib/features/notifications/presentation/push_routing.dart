import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/features/auth/presentation/session_controller.dart';
import 'package:jazlah/features/notifications/presentation/notifications_providers.dart';

final pushRoutingProvider = Provider<void>((ref) {
  final router = ref.watch(routerProvider);
  final subscription = ref.watch(pushTapsProvider).listen((data) {
    final session = ref.read(sessionProvider);
    if (session != SessionStatus.unknown && session != SessionStatus.signedIn) return;
    final location = _pushOrderLocation(data);
    if (location != null) router.go(location);
  });
  ref.onDispose(() => unawaited(subscription.cancel()));
});

String? _pushOrderLocation(Map<String, dynamic> data) {
  final id = data['id'];
  if (data['route'] != 'order' || id is! String || id.trim().isEmpty || id == '.' || id == '..') return null;
  return Routes.order(Uri.encodeComponent(id));
}
