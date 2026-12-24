import 'dart:async';

import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:jazlah/app/app.dart';
import 'package:jazlah/app/providers.dart';
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/features/auth/presentation/session_controller.dart';
import 'package:jazlah/features/notifications/data/device_token_source.dart';
import 'package:jazlah/features/notifications/data/fcm_push.dart';
import 'package:jazlah/features/notifications/presentation/notifications_providers.dart';

import '../../helpers/fake_api.dart';
import 'device_registration_test.dart' show preferences;
import 'notifications_test.dart' show SignedInSession, repository;

class FakeNotificationSettings extends Fake implements NotificationSettings {
  FakeNotificationSettings(this.authorizationStatus);

  @override
  final AuthorizationStatus authorizationStatus;
}

class FakeMessaging extends Fake implements FirebaseMessaging {
  final refresh = StreamController<String>(sync: true);
  final autoInit = <bool>[];
  AuthorizationStatus status = AuthorizationStatus.authorized;
  int permissionRequests = 0;
  bool deleted = false;

  @override
  Stream<String> get onTokenRefresh => refresh.stream;

  @override
  Future<NotificationSettings> getNotificationSettings() async => FakeNotificationSettings(status);

  @override
  Future<NotificationSettings> requestPermission({
    bool alert = true,
    bool announcement = false,
    bool badge = true,
    bool carPlay = false,
    bool criticalAlert = false,
    bool provisional = false,
    bool sound = true,
    bool providesAppNotificationSettings = false,
  }) async {
    permissionRequests++;
    return FakeNotificationSettings(status);
  }

  @override
  Future<String?> getToken({String? vapidKey, String? serviceWorkerScriptPath}) async => 'first-token';

  @override
  Future<void> setAutoInitEnabled(bool enabled) async => autoInit.add(enabled);

  @override
  Future<void> deleteToken() async => deleted = true;
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  test('registers the FCM token, replaces its server entry on refresh and deletes the token on logout', () async {
    final messaging = FakeMessaging();
    addTearDown(messaging.refresh.close);
    final http = FakeHttp((request) {
      if (request.method == 'DELETE') {
        expect(messaging.deleted, isFalse);
        return const HttpAnswer(204, '');
      }
      final token = jsonBody(request)['fcmToken'];
      return HttpAnswer(201, {
        'id': token == 'first-token' ? 'd1' : 'd2',
        'platform': 'android',
        'appVersion': '1.0.0',
      });
    });
    final prefs = await preferences();
    final source = FcmDeviceTokenSource(
      messaging,
      prefs,
      appVersion: '1.0.0',
      afterFrame: () async => fail('Permission was already granted'),
    );
    final registration = DeviceRegistration(source, repository(http), prefs);

    await registration.register();
    messaging.refresh.add('updated-token');
    await registration.unregister();

    expect(http.requests.map((request) => '${request.method} ${request.path}'), [
      'POST /v1/customer/devices',
      'POST /v1/customer/devices',
      'DELETE /v1/customer/devices/d1',
      'DELETE /v1/customer/devices/d2',
    ]);
    expect(http.requests.where((request) => request.method == 'POST').map((r) => jsonBody(r)['fcmToken']), [
      'first-token',
      'updated-token',
    ]);
    expect(messaging.autoInit, [true, false]);
    expect(messaging.deleted, isTrue);
    expect(prefs.getString('notifications.deviceId'), isNull);
  });

  test('asks after the signed-in frame and remembers a denied prompt', () async {
    final messaging = FakeMessaging()..status = AuthorizationStatus.denied;
    final frame = Completer<void>();
    final prefs = await preferences();
    final source = FcmDeviceTokenSource(messaging, prefs, appVersion: '1.0.0', afterFrame: () => frame.future);

    final first = source.current();
    expect(messaging.permissionRequests, 0);
    frame.complete();
    expect(await first, isNull);
    expect(await source.current(), isNull);
    expect(messaging.permissionRequests, 1);
    expect(messaging.autoInit, isEmpty);
  });

  for (final platform in [TargetPlatform.android, TargetPlatform.iOS]) {
    test('${platform.name} with no Firebase config leaves push on the no-op port', () async {
      debugDefaultTargetPlatformOverride = platform;
      addTearDown(() => debugDefaultTargetPlatformOverride = null);
      const channel = MethodChannel('jazlah/push');
      final messenger = TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger;
      final calls = <String>[];
      messenger.setMockMethodCallHandler(channel, (call) async {
        calls.add(call.method);
        return null;
      });
      addTearDown(() => messenger.setMockMethodCallHandler(channel, null));

      expect(await FcmPush.start(await preferences()), isNull);
      expect(calls, ['configuredAppVersion']);
      final container = ProviderContainer();
      addTearDown(container.dispose);
      expect(await container.read(deviceTokenSourceProvider).current(), isNull);
    });
  }

  testWidgets('routes cold and live notification taps to the order and ignores unknown routes', (tester) async {
    final taps = StreamController<Map<String, dynamic>>();
    final router = GoRouter(
      routes: [
        GoRoute(path: '/', builder: (_, _) => const Text('home')),
        GoRoute(path: '/orders/:id', builder: (_, state) => Text('order ${state.pathParameters['id']}')),
      ],
    );
    addTearDown(router.dispose);
    addTearDown(taps.close);
    final prefs = await preferences();
    // A tap from a terminated process arrives before the app subscribes.
    taps.add({'route': 'order', 'id': 'first'});
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          prefsProvider.overrideWithValue(prefs),
          routerProvider.overrideWithValue(router),
          sessionProvider.overrideWith(SignedInSession.new),
          pushTapsProvider.overrideWithValue(taps.stream),
        ],
        child: const JazlahApp(),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('order first'), findsOneWidget);

    taps.add({'route': 'external', 'id': 'ignored'});
    await tester.pumpAndSettle();
    expect(find.text('order first'), findsOneWidget);

    taps.add({'route': 'order', 'id': 'second'});
    await tester.pumpAndSettle();
    expect(find.text('order second'), findsOneWidget);
    await tester.pumpWidget(const SizedBox());
  });

  testWidgets('taps on the occasion payment and reminder kinds (#122) open the request detail', (tester) async {
    final taps = StreamController<Map<String, dynamic>>();
    final router = GoRouter(
      routes: [
        GoRoute(path: '/', builder: (_, _) => const Text('home')),
        GoRoute(path: '/occasions/:id', builder: (_, state) => Text('occasion ${state.pathParameters['id']}')),
      ],
    );
    addTearDown(router.dispose);
    addTearDown(taps.close);
    final prefs = await preferences();
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          prefsProvider.overrideWithValue(prefs),
          routerProvider.overrideWithValue(router),
          sessionProvider.overrideWith(SignedInSession.new),
          pushTapsProvider.overrideWithValue(taps.stream),
        ],
        child: const JazlahApp(),
      ),
    );
    await tester.pumpAndSettle();
    for (final type in [
      'occasion_balance_due',
      'occasion_balance_overdue',
      'occasion_reminder_d3',
      'occasion_reminder_d1',
    ]) {
      taps.add({'type': type, 'route': 'occasion', 'id': 'oc-$type'});
      await tester.pumpAndSettle();
      expect(find.text('occasion oc-$type'), findsOneWidget, reason: type);
    }
    await tester.pumpWidget(const SizedBox());
  });
}
