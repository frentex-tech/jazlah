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
    final location = notificationLocation(data['route'], data['id'], conversationId: data['conversationId']);
    if (location != null) router.go(location);
  });
  ref.onDispose(() => unawaited(subscription.cancel()));
});

/// Where a notification opens, for the inbox and push taps alike: only allowlisted routes with a usable id.
String? notificationLocation(Object? route, Object? id, {Object? conversationId}) {
  if (id is! String || id.trim().isEmpty || id == '.' || id == '..') return null;
  return switch (route) {
    'order' => Routes.order(Uri.encodeComponent(id)),
    'charity' => Routes.myCharitySacrifice(id),
    // Every occasion kind (contract §10) carries the route `occasion` and the request id; the route is flag-gated.
    'occasion' => Routes.occasion(Uri.encodeComponent(id)),
    // animals.md: every animal notice; AnimalsGate gates it.
    'animal' => Routes.animal(Uri.encodeComponent(id)),
    // feed.md §8: the owner lists (the id is the listing / request; no owner detail screen yet). FeedGate gates them.
    'feed_listing' => Routes.myFeedListingOf(id),
    // moderation.md: the application with its answer, and the feed home after a ban or its end.
    'feed_seller' => Routes.feedSellerApply,
    'feed' => Routes.feed,
    // A seller's reply opens its chat; the other request notices, and replies from before it was sent, the list.
    'feed_buy_request' when conversationId is String && conversationId.trim().isNotEmpty => Routes.chat(
      Uri.encodeComponent(conversationId),
    ),
    'feed_buy_request' => Routes.myFeedRequests,
    // Push only, with no inbox row (chat.md §10); the route is flag-gated.
    'chat' => Routes.chat(Uri.encodeComponent(id)),
    // Every visit notice (visits.md §7.1): the booking; the route is flag-gated.
    'visit' => Routes.visit(Uri.encodeComponent(id)),
    _ => null,
  };
}
