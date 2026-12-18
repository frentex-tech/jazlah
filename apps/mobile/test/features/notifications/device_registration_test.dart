import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazla_api/jazla_api.dart';
import 'package:jazlah/app/providers.dart';
import 'package:jazlah/core/config/env.dart';
import 'package:jazlah/core/storage/prefs.dart';
import 'package:jazlah/core/storage/token_storage.dart';
import 'package:jazlah/features/auth/data/auth_repository.dart';
import 'package:jazlah/features/auth/presentation/session_controller.dart';
import 'package:jazlah/features/notifications/data/device_token_source.dart';
import 'package:jazlah/features/notifications/presentation/notifications_providers.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../../helpers/fake_api.dart';
import '../../helpers/fakes.dart';
import 'notifications_test.dart' show repository;

class TokenSource implements DeviceTokenSource {
  @override
  Future<RegisterDeviceDto?> current({bool prompt = false}) async => RegisterDeviceDto(
    fcmToken: 'test-token',
    platform: RegisterDeviceDtoPlatformEnum.android,
    appVersion: '1.0.0',
  );
}

class DelayedToken implements DeviceTokenSource {
  final ready = Completer<RegisterDeviceDto?>();
  @override
  Future<RegisterDeviceDto?> current({bool prompt = false}) => ready.future;
}

Future<Prefs> preferences() async {
  SharedPreferences.setMockInitialValues({});
  return Prefs.load();
}

void main() {
  test('no-op token source makes no device request', () async {
    final http = FakeHttp((_) => throw StateError('No requests expected'));
    final registration = DeviceRegistration(NoopDeviceTokenSource(), repository(http), await preferences());
    await registration.register();
    await registration.unregister();
    expect(http.requests, isEmpty);
  });

  test('persists server device id and unregisters restored registration', () async {
    final prefs = await preferences();
    final http = FakeHttp(
      (r) => r.method == 'POST'
          ? const HttpAnswer(201, {'id': 'device-1', 'platform': 'android', 'appVersion': '1.0.0'})
          : const HttpAnswer(204, ''),
    );
    await DeviceRegistration(TokenSource(), repository(http), prefs).register();
    final restored = DeviceRegistration(NoopDeviceTokenSource(), repository(http), prefs);
    await restored.unregister();
    expect(http.requests.last.path, '/v1/customer/devices/device-1');
    expect(prefs.getString('notifications.deviceId'), isNull);
  });

  test('logout waits for registration then removes the server device', () async {
    final source = DelayedToken();
    final http = FakeHttp(
      (r) => r.method == 'POST'
          ? const HttpAnswer(201, {'id': 'd1', 'platform': 'android', 'appVersion': '1.0.0'})
          : const HttpAnswer(204, ''),
    );
    final registration = DeviceRegistration(source, repository(http), await preferences());
    final registering = registration.register();
    final removing = registration.unregister();
    source.ready.complete(await TokenSource().current());
    await registering;
    await removing;
    expect(http.requests.map((r) => r.method), ['POST', 'DELETE']);
  });

  test('session registers on restore and unregisters while auth still exists', () async {
    final prefs = await preferences();
    final tokens = MemoryTokens(const AuthTokens(accessToken: 'a', refreshToken: 'r'));
    final http = FakeHttp((r) {
      expect(tokens.tokens, isNotNull);
      return r.method == 'POST'
          ? const HttpAnswer(201, {'id': 'd1', 'platform': 'android', 'appVersion': '1.0.0'})
          : const HttpAnswer(204, '');
    });
    final container = ProviderContainer(
      overrides: [
        envProvider.overrideWithValue(const Env(Flavor.dev)),
        prefsProvider.overrideWithValue(prefs),
        tokenStorageProvider.overrideWithValue(tokens),
        authRepositoryProvider.overrideWithValue(MockAuthRepository(tokens)),
        notificationsRepositoryProvider.overrideWithValue(repository(http)),
        deviceTokenSourceProvider.overrideWithValue(TokenSource()),
      ],
    );
    addTearDown(container.dispose);
    container.read(sessionProvider);
    await Future<void>.delayed(Duration.zero);
    expect(container.read(sessionProvider), SessionStatus.signedIn);
    await container.read(sessionProvider.notifier).signOut();
    expect(http.requests.map((r) => r.method), ['POST', 'DELETE']);
    expect(tokens.tokens, isNull);
  });

  test('sign-in never asks for the push permission; only an explicit prompt does (after the first order)', () async {
    final source = _Recording();
    final registration = DeviceRegistration(source, repository(FakeHttp((_) => null)), await preferences());
    await registration.register();
    await registration.retry();
    expect(source.prompts, [false, false]);
    await registration.register(prompt: true);
    expect(source.prompts.last, isTrue);
  });

  test('offline removal does not block logout or retain account device id', () async {
    final prefs = await preferences();
    await prefs.setString('notifications.deviceId', 'd1');
    final registration = DeviceRegistration(
      NoopDeviceTokenSource(),
      repository(FakeHttp((_) => apiError(503, 'SERVICE_UNAVAILABLE'))),
      prefs,
    );
    await registration.unregister();
    expect(prefs.getString('notifications.deviceId'), isNull);
  });
}

class _Recording implements DeviceTokenSource {
  final prompts = <bool>[];

  @override
  Future<RegisterDeviceDto?> current({bool prompt = false}) async {
    prompts.add(prompt);
    return null;
  }
}
