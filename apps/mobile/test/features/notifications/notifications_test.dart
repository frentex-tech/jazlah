import 'dart:async';

import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazla_api/jazla_api.dart';
import 'package:jazlah/app/providers.dart';
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/storage/token_storage.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/auth/data/auth_repository.dart';
import 'package:jazlah/features/auth/presentation/session_controller.dart';
import 'package:jazlah/features/notifications/data/notifications_repository.dart';
import 'package:jazlah/features/notifications/domain/app_notification.dart';
import 'package:jazlah/features/notifications/presentation/notifications_providers.dart';
import 'package:jazlah/features/notifications/presentation/notifications_screen.dart';
import 'package:jazlah/features/notifications/presentation/push_routing.dart';

import '../../helpers/fake_api.dart';
import '../../helpers/fakes.dart';
import '../../helpers/pump_screen.dart';

Map<String, Object?> entry(String id, {bool read = false, String route = 'order'}) => {
  'id': id,
  'type': 'order.confirmed',
  'titleAr': 'تأكد طلبك',
  'titleEn': 'Order confirmed',
  'bodyAr': 'طلبك تحت التجهيز',
  'bodyEn': 'We are preparing your order',
  'data': {'route': route, 'id': 'order-1'},
  'readAt': read ? '2026-12-01T10:00:00Z' : null,
  'createdAt': '2026-12-01T09:00:00Z',
};

Map<String, Object?> notificationPage({String? cursor}) => {
  'items': [
    {...entry(cursor == null ? 'n1' : 'n2'), if (cursor != null) 'titleAr': 'تحديث أقدم'},
  ],
  'nextCursor': cursor == null ? 'next' : null,
};

ApiNotificationsRepository repository(FakeHttp http) => ApiNotificationsRepository(
  JazlaApi(dio: Dio(BaseOptions(baseUrl: 'https://api.test'))..httpClientAdapter = http),
);

Future<void> pumpInbox(WidgetTester tester, FakeHttp http, {String locale = 'ar'}) async {
  final tokens = MemoryTokens(const AuthTokens(accessToken: 'a', refreshToken: 'r'));
  await tester.pumpScreen(
    const NotificationsScreen(),
    prefs: {'locale': locale, 'onboardingSeen': true},
    overrides: [
      apiProvider.overrideWithValue(
        JazlaApi(dio: Dio(BaseOptions(baseUrl: 'https://api.test'))..httpClientAdapter = http),
      ),
      tokenStorageProvider.overrideWithValue(tokens),
      authRepositoryProvider.overrideWithValue(MockAuthRepository(tokens)),
    ],
  );
  await tester.pumpAndSettle();
}

Future<void> tapVisible(WidgetTester tester, Finder target) async {
  await tester.ensureVisible(target);
  // ensureVisible can jump the scroll offset. Finish layout before hit-testing
  // the next tap, especially after retry replaces a tall error panel.
  await tester.pumpAndSettle();
  await tester.tap(target);
  await tester.pumpAndSettle();
}

/// Dio starts requests on the event queue. A static loading skeleton can leave
/// no scheduled frame before the adapter runs, so frame settling alone is not
/// a completion signal for a page created during the pagination rebuild.
Future<void> pumpUntil(WidgetTester tester, bool Function() complete, String reason) async {
  for (var attempt = 0; attempt < 100; attempt++) {
    if (complete()) return;
    await tester.pump(const Duration(milliseconds: 20));
  }
  fail(reason);
}

void main() {
  testWidgets('loading inbox uses skeleton rows', (tester) async {
    final pending = Completer<NotificationsPage>();
    await tester.pumpScreen(
      const NotificationsScreen(),
      overrides: [
        sessionProvider.overrideWith(SignedInSession.new),
        notificationPageProvider(null).overrideWith((ref) => pending.future),
        unreadNotificationsProvider.overrideWith((ref) => 0),
      ],
    );
    await tester.pump();
    expect(find.byType(JSkeletonRow), findsOneWidget);
    pending.complete((items: const <AppNotification>[], nextCursor: null));
    await tester.pumpAndSettle();
  });

  testWidgets('header displays unread badge with accessible count', (tester) async {
    final semantics = tester.ensureSemantics();
    await tester.pumpScreen(
      Scaffold(
        body: JAppHeader.home(
          title: 'JAZLA',
          location: 'Riyadh',
          notificationsLabel: 'Notifications',
          cartLabel: 'Cart',
          notificationCount: 3,
          onNotifications: () {},
        ),
      ),
    );
    expect(find.text('3'), findsOneWidget);
    expect(find.bySemanticsLabel('Notifications 3'), findsOneWidget);
    semantics.dispose();
  });

  testWidgets('unknown navigation data is marked read without opening a route', (tester) async {
    final http = FakeHttp((r) {
      if (r.path.endsWith('unread-count')) return {'count': 1};
      if (r.method == 'POST') return const HttpAnswer(204, '');
      return {
        'items': [entry('n1', route: 'external')],
        'nextCursor': null,
      };
    });
    await pumpInbox(tester, http);
    await tapVisible(tester, find.text('تأكد طلبك'));
    expect(find.byType(NotificationsScreen), findsOneWidget);
    expect(http.to('/v1/customer/notifications/n1/read'), hasLength(1));
  });

  testWidgets('root inbox back falls back to home', (tester) async {
    await pumpInbox(
      tester,
      FakeHttp((r) => r.path.endsWith('unread-count') ? {'count': 0} : {'items': <Object>[], 'nextCursor': null}),
    );
    final back = find.byIcon(JIcons.caretRight);
    await tapVisible(tester, back);
    expect(find.text('route:/home'), findsOneWidget);
  });

  testWidgets('read-all stays available when unread count fails', (tester) async {
    var readAll = false;
    await pumpInbox(
      tester,
      FakeHttp((r) {
        if (r.path.endsWith('unread-count')) return apiError(500, 'INTERNAL_ERROR');
        if (r.path.endsWith('read-all')) {
          readAll = true;
          return const HttpAnswer(204, '');
        }
        return {
          'items': [entry('n1', read: readAll)],
          'nextCursor': null,
        };
      }),
    );
    await tapVisible(tester, find.text('تحديد الكل كمقروء'));
    expect(readAll, isTrue);
  });

  testWidgets('read-all clears the unread marker on every loaded page and the count (client, #959)', (tester) async {
    var readAll = false;
    Future<void> settle() async {
      // The page requests run on real async in the fake adapter.
      await tester.runAsync(() => Future<void>.delayed(const Duration(milliseconds: 50)));
      await tester.pumpAndSettle();
    }

    final http = FakeHttp((r) {
      if (r.path.endsWith('unread-count')) return {'count': readAll ? 0 : 2};
      if (r.path.endsWith('read-all')) {
        readAll = true;
        return const HttpAnswer(204, '');
      }
      final older = r.queryParameters['cursor'] != null;
      return {
        'items': [entry(older ? 'n2' : 'n1', read: readAll)],
        'nextCursor': older ? null : 'next',
      };
    });
    await pumpInbox(tester, http);
    await tapVisible(tester, find.widgetWithText(TextButton, 'عرض المزيد'));
    await settle();
    expect(find.text('غير مقروء', skipOffstage: false), findsNWidgets(2));
    await tapVisible(tester, find.text('تحديد الكل كمقروء'));
    await settle();
    expect(find.text('غير مقروء', skipOffstage: false), findsNothing);
    // Both pages and the count were read again.
    expect(http.to('/v1/customer/notifications').length, 4);
  });

  testWidgets('read-all shows every loaded item read even if the re-read is stale (client, #959)', (tester) async {
    await pumpInbox(
      tester,
      FakeHttp((r) {
        if (r.path.endsWith('unread-count')) return {'count': 1};
        if (r.path.endsWith('read-all')) return const HttpAnswer(204, '');
        return {
          'items': [entry('n1')],
          'nextCursor': null,
        };
      }),
    );
    expect(find.text('غير مقروء'), findsOneWidget);
    await tapVisible(tester, find.text('تحديد الكل كمقروء'));
    expect(find.text('غير مقروء'), findsNothing);
  });

  test('pagination fixture exposes nextCursor through the generated repository', () async {
    final first = notificationPage();
    expect(first.keys, unorderedEquals(['items', 'nextCursor']));
    expect(first['nextCursor'], 'next');
    final http = FakeHttp((r) => notificationPage(cursor: r.queryParameters['cursor'] as String?));
    final repo = repository(http);
    final page = await repo.list();
    expect(page.nextCursor, 'next');
    expect(page.items.single.id, 'n1');
    final last = await repo.list(cursor: page.nextCursor);
    expect(last.items.single.id, 'n2');
    expect(last.nextCursor, isNull);
    expect(http.requests.last.queryParameters['cursor'], 'next');
  });

  test('generated client lists pages, counts, marks read, registers and unregisters', () async {
    final http = FakeHttp((r) {
      if (r.path.endsWith('unread-count')) return {'count': 3};
      if (r.path.endsWith('/devices') && r.method == 'POST') {
        return const HttpAnswer(201, {'id': 'device-1', 'platform': 'android', 'appVersion': '1.0.0'});
      }
      if (r.method == 'GET') {
        return {
          'items': [entry('n1')],
          'nextCursor': 'next',
        };
      }
      return const HttpAnswer(204, '');
    });
    final repo = repository(http);
    final page = await repo.list(cursor: 'cursor');
    expect(page.items.single.titleAr, 'تأكد طلبك');
    expect(page.nextCursor, 'next');
    expect(http.requests.first.queryParameters, {'cursor': 'cursor', 'limit': 20});
    expect(await repo.unreadCount(), 3);
    await repo.read('n1');
    await repo.readAll();
    expect(
      await repo.register(
        RegisterDeviceDto(fcmToken: 'token', platform: RegisterDeviceDtoPlatformEnum.android, appVersion: '1.0.0'),
      ),
      'device-1',
    );
    await repo.unregister('device-1');
    expect(
      http.requests.map((r) => '${r.method} ${r.path}'),
      containsAll([
        'POST /v1/customer/notifications/n1/read',
        'POST /v1/customer/notifications/read-all',
        'POST /v1/customer/devices',
        'DELETE /v1/customer/devices/device-1',
      ]),
    );
  });

  test('repository maps HTTP failures to ApiError', () async {
    final repo = repository(FakeHttp((_) => apiError(503, 'SERVICE_UNAVAILABLE')));
    await expectLater(repo.list(), throwsA(isA<ApiError>()));
    await expectLater(repo.read('n1'), throwsA(isA<ApiError>()));
    await expectLater(repo.readAll(), throwsA(isA<ApiError>()));
    await expectLater(repo.unregister('d1'), throwsA(isA<ApiError>()));
  });

  testWidgets('Arabic list marks unread item and opens authenticated order route', (tester) async {
    var read = false;
    final http = FakeHttp((r) {
      if (r.path.endsWith('unread-count')) return {'count': read ? 0 : 1};
      if (r.path.endsWith('/read')) {
        read = true;
        return const HttpAnswer(204, '');
      }
      return {
        'items': [entry('n1', read: read)],
        'nextCursor': null,
      };
    });
    await pumpInbox(tester, http);
    expect(find.text('غير مقروء'), findsOneWidget);
    expect(Directionality.of(tester.element(find.text('تأكد طلبك'))), TextDirection.rtl);
    await tapVisible(tester, find.text('تأكد طلبك'));
    expect(read, isTrue);
    expect(find.text('route:/orders/order-1'), findsOneWidget);
  });

  testWidgets('English read all updates unread state without navigation', (tester) async {
    var read = false;
    final http = FakeHttp((r) {
      if (r.path.endsWith('unread-count')) return {'count': read ? 0 : 1};
      if (r.path.endsWith('read-all')) {
        read = true;
        return const HttpAnswer(204, '');
      }
      return {
        'items': [entry('n1', read: read)],
        'nextCursor': null,
      };
    });
    await pumpInbox(tester, http, locale: 'en');
    expect(find.text('Order confirmed'), findsOneWidget);
    await tapVisible(tester, find.text('Mark all as read'));
    expect(read, isTrue);
    expect(find.text('Unread'), findsNothing);
  });

  testWidgets('empty inbox', (tester) async {
    await pumpInbox(
      tester,
      FakeHttp((r) => r.path.endsWith('unread-count') ? {'count': 0} : {'items': <Object>[], 'nextCursor': null}),
    );
    expect(find.text('ما عندك إشعارات للحين'), findsOneWidget);
  });

  testWidgets('error retries and pagination loads older notifications', (tester) async {
    var fail = true;
    final http = FakeHttp((r) {
      if (r.path.endsWith('unread-count')) return {'count': 0};
      if (fail) return apiError(500, 'INTERNAL_ERROR');
      return notificationPage(cursor: r.queryParameters['cursor'] as String?);
    });
    await pumpInbox(tester, http);
    expect(find.text('ما قدرنا نحمّل الإشعارات. حاول مرة ثانية.'), findsOneWidget);
    fail = false;
    await tapVisible(tester, find.text('إعادة المحاولة'));
    final more = find.widgetWithText(TextButton, 'عرض المزيد');
    expect(tester.widget<TextButton>(more).onPressed, isNotNull);
    await tapVisible(tester, more);
    await pumpUntil(
      tester,
      () => http.requests.any((r) => r.queryParameters['cursor'] == 'next'),
      'Show more must send the next-cursor request',
    );
    expect(http.requests.where((r) => r.queryParameters['cursor'] == 'next'), hasLength(1));
    final older = find.text('تحديث أقدم');
    await pumpUntil(tester, () => older.evaluate().isNotEmpty, 'The next page must render its older notification');
    await tester.scrollUntilVisible(older, 100);
    await tester.ensureVisible(older);
    expect(older, findsOneWidget);
    expect(find.text('تأكد طلبك'), findsOneWidget);
    expect(find.text('عرض المزيد'), findsNothing);
  });

  testWidgets('failed mark read shows error and does not navigate', (tester) async {
    final http = FakeHttp((r) {
      if (r.path.endsWith('unread-count')) return {'count': 1};
      if (r.method == 'POST') return apiError(500, 'INTERNAL_ERROR');
      return {
        'items': [entry('n1')],
        'nextCursor': null,
      };
    });
    await pumpInbox(tester, http);
    await tapVisible(tester, find.text('تأكد طلبك'));
    expect(find.byType(SnackBar), findsOneWidget);
    expect(find.text('غير مقروء'), findsOneWidget);
  });

  group('charity_executed (route charity)', () {
    test('inbox and push taps open only allowlisted routes with a usable id', () {
      expect(notificationLocation('order', 'o-1'), '/orders/o-1');
      expect(notificationLocation('charity', 's-118'), '/account/charity?sacrifice=s-118');
      expect(notificationLocation('charity', null), isNull);
      expect(notificationLocation('order', null), isNull);
      expect(notificationLocation('order', '  '), isNull);
      expect(notificationLocation('charity', '..'), isNull);
      expect(notificationLocation('external', 'x'), isNull);
      expect(notificationLocation(null, 'x'), isNull);
    });

    AppNotification item(String id, {String? route, String? target}) => AppNotification(
      id: id,
      titleAr: 'تم ذبح $id',
      titleEn: 'Slaughtered $id',
      bodyAr: 'شاهد التوثيق',
      bodyEn: 'Watch the proof',
      route: route,
      targetId: target,
      createdAt: DateTime.utc(2026, 12, 18),
    );

    Future<_Repo> pumpWith(WidgetTester tester, List<AppNotification> items) async {
      final repo = _Repo(items);
      await tester.pumpScreen(
        const NotificationsScreen(),
        overrides: [
          sessionProvider.overrideWith(SignedInSession.new),
          notificationsRepositoryProvider.overrideWithValue(repo),
        ],
      );
      await tester.pumpAndSettle();
      return repo;
    }

    test('the inbox maps the API route charity (#549)', () async {
      final http = FakeHttp(
        (_) => {
          'items': [
            {
              ...entry('n1'),
              'data': {'route': 'charity', 'id': 's-118'},
            },
          ],
          'nextCursor': null,
        },
      );
      final n = (await repository(http).list()).items.single;
      expect((n.route, n.targetId), ('charity', 's-118'));
    });

    test('the inbox maps the API route occasion to the request detail, for every occasion kind (#124, #122)', () async {
      const kinds = [
        'occasion_quoted',
        'occasion_rejected',
        'occasion_expired',
        'occasion_balance_due',
        'occasion_balance_overdue',
        'occasion_reminder_d3',
        'occasion_reminder_d1',
      ];
      final http = FakeHttp(
        (_) => {
          'items': [
            for (final k in kinds)
              {
                ...entry(k),
                'type': k,
                'data': {'route': 'occasion', 'id': 'oc-$k'},
              },
          ],
          'nextCursor': null,
        },
      );
      final items = (await repository(http).list()).items;
      expect(
        [for (final n in items) notificationLocation(n.route, n.targetId)],
        [
          for (final k in kinds) Routes.occasion('oc-$k'),
        ],
      );
    });

    test('the inbox opens a visit and a reserved animal (visits.md §7.1, animals.md)', () async {
      final http = FakeHttp(
        (_) => {
          'items': [
            for (final route in ['visit', 'animal'])
              {
                ...entry('n-$route'),
                'data': {'route': route, 'id': 'x-1'},
              },
          ],
          'nextCursor': null,
        },
      );
      final items = (await repository(http).list()).items;
      expect(
        [for (final n in items) notificationLocation(n.route, n.targetId)],
        [
          Routes.visit('x-1'),
          Routes.animal('x-1'),
        ],
      );
    });

    test('the inbox maps the feed routes to their screens (feed.md §8, moderation.md)', () async {
      final http = FakeHttp(
        (_) => {
          'items': [
            {
              ...entry('n1'),
              'data': {'route': 'feed_listing', 'id': 'l-1'},
            },
            {
              ...entry('n2'),
              'data': {'route': 'feed_buy_request', 'id': 'r-1'},
            },
            {
              ...entry('n3'),
              'data': {'route': 'feed_seller', 'id': 'a-1'},
            },
            {
              ...entry('n4'),
              'data': {'route': 'feed', 'id': 'u-1'},
            },
            {
              ...entry('n5'),
              'data': {'route': 'feed_buy_request', 'id': 'r-1', 'conversationId': 'c-1'},
            },
          ],
          'nextCursor': null,
        },
      );
      final items = (await repository(http).list()).items;
      expect(
        [for (final n in items) n.route],
        ['feed_listing', 'feed_buy_request', 'feed_seller', 'feed', 'feed_buy_request'],
      );
      expect(
        [for (final n in items) notificationLocation(n.route, n.targetId, conversationId: n.conversationId)],
        [Routes.myFeedListingOf('l-1'), Routes.myFeedRequests, Routes.feedSellerApply, Routes.feed, Routes.chat('c-1')],
      );
    });

    testWidgets('tapping it opens my charity', (tester) async {
      final repo = await pumpWith(tester, [item('n1', route: 'charity', target: 's-118')]);
      await tapVisible(tester, find.text('تم ذبح n1'));
      expect(repo.marked, ['n1']);
      expect(find.text('route:/account/charity'), findsOneWidget);
    });

    testWidgets('an item without a target is marked read and opens nothing', (tester) async {
      final repo = await pumpWith(tester, [item('n2', route: 'order'), item('n3')]);
      await tapVisible(tester, find.text('تم ذبح n2'));
      await tapVisible(tester, find.text('تم ذبح n3'));
      expect(repo.marked, ['n2', 'n3']);
      expect(find.byType(NotificationsScreen), findsOneWidget);
    });
  });
}

class SignedInSession extends SessionController {
  @override
  SessionStatus build() => SessionStatus.signedIn;
}

class _Repo implements NotificationsRepository {
  _Repo(this.items);

  final List<AppNotification> items;
  final marked = <String>[];

  @override
  Future<NotificationsPage> list({String? cursor}) async => (items: items, nextCursor: null);
  @override
  Future<int> unreadCount() async => items.length - marked.length;
  @override
  Future<void> read(String id) async => marked.add(id);
  @override
  Future<void> readAll() async {}
  @override
  Future<String> register(RegisterDeviceDto device) async => 'd';
  @override
  Future<void> unregister(String deviceId) async {}
}
