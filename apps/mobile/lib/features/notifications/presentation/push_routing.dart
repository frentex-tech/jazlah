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
    final location = notificationLocation(data['route'], data['id']);
    if (location != null) router.go(location);
  });
  ref.onDispose(() => unawaited(subscription.cancel()));
});

/// Where a notification opens, for the inbox and push taps alike: only allowlisted routes with a usable id.
String? notificationLocation(Object? route, Object? id) {
  if (id is! String || id.trim().isEmpty || id == '.' || id == '..') return null;
  return switch (route) {
    'order' => Routes.order(Uri.encodeComponent(id)),
    'charity' => Routes.myCharitySacrifice(id),
    // Every occasion kind (contract §10) carries the route `occasion` and the request id; the route is flag-gated.
    'occasion' => Routes.occasion(Uri.encodeComponent(id)),
    // feed.md §8: the owner lists (the id is the listing / request; no owner detail screen yet). FeedGate gates them.
    'feed_listing' => Routes.myFeedListings,
    'feed_buy_request' => Routes.myFeedRequests,
    // Push only, with no inbox row (chat.md §10); the route is flag-gated.
    'chat' => Routes.chat(Uri.encodeComponent(id)),
    _ => null,
  };
}
