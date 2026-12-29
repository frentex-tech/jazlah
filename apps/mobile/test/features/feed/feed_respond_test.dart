import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/features/auth/presentation/session_controller.dart';
import 'package:jazlah/features/feed/data/feed_repository.dart';
import 'package:jazlah/features/feed/domain/feed.dart';
import 'package:jazlah/features/feed/presentation/feed_providers.dart';
import 'package:jazlah/features/feed/presentation/requests/buy_requests_screen.dart';

import '../../helpers/pump_screen.dart';

class _SignedIn extends SessionController {
  @override
  SessionStatus build() => SessionStatus.signedIn;
}

class _RespondFeed extends MockFeedRepository {
  _RespondFeed() : super(delay: Duration.zero, now: () => DateTime.utc(2026, 12, 25, 9));

  @override
  Future<FeedConversation> respond(String requestId) async => FeedConversation(
    id: 'conv-direct-1',
    contextType: 'feed_buy_request',
    contextId: requestId,
    counterpartName: 'Mansour',
  );
}

void main() {
  testWidgets('responding to a buy request opens the returned conversation directly without a second open call', (
    t,
  ) async {
    var openCalled = false;
    String? openedId;
    Object? openedExtra;

    await t.pumpScreen(
      const BuyRequestsScreen(),
      flags: const {Feature.feed, Feature.chat},
      prefs: const {'locale': 'en', 'onboardingSeen': true},
      routes: [
        GoRoute(
          path: Routes.chat(':id'),
          builder: (_, s) {
            openedId = s.pathParameters['id'];
            openedExtra = s.extra;
            return const Scaffold(body: Text('CHAT_SCREEN'));
          },
        ),
      ],
      overrides: [
        sessionProvider.overrideWith(_SignedIn.new),
        feedRepositoryProvider.overrideWithValue(_RespondFeed()),
        feedChatProvider.overrideWithValue((_, _, {required contextType, required contextId}) async {
          openCalled = true;
          throw StateError('Should not call openConversation on respond');
        }),
      ],
    );
    await t.pumpAndSettle();

    await t.tap(find.text('Send your offer').first);
    await t.pumpAndSettle();

    expect(openCalled, isFalse);
    expect(openedId, 'conv-direct-1');
    expect(openedExtra, 'Mansour');
    expect(find.text('CHAT_SCREEN'), findsOneWidget);
  });
}
