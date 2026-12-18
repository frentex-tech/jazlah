import 'dart:async';

import 'package:jazla_api/jazla_api.dart';
import 'package:jazlah/core/storage/prefs.dart';
import 'package:jazlah/features/notifications/data/notifications_repository.dart';

/// Provides the device token when push is configured for this build.
// ignore: one_member_abstracts, token acquisition is a replaceable platform port.
abstract interface class DeviceTokenSource {
  /// The device, or null without permission. [prompt]: ask the system for permission if it was never asked.
  Future<RegisterDeviceDto?> current({bool prompt = false});
}

abstract interface class RefreshingDeviceTokenSource implements DeviceTokenSource {
  Stream<RegisterDeviceDto> get refreshed;
  Future<void> delete();
}

class NoopDeviceTokenSource implements DeviceTokenSource {
  @override
  Future<RegisterDeviceDto?> current({bool prompt = false}) async => null;
}

/// Persists the server id so a restored session can unregister before logout.
/// Serializing registration and removal prevents an in-flight registration from
/// leaving a device attached after logout.
class DeviceRegistration {
  DeviceRegistration(this._source, this._repository, this._prefs);
  final DeviceTokenSource _source;
  final NotificationsRepository _repository;
  final Prefs _prefs;
  Future<void> _pending = Future<void>.value();
  StreamSubscription<RegisterDeviceDto>? _refresh;
  String? _registeredToken;
  bool _active = false;
  static const _key = 'notifications.deviceId';

  /// Registers the device if push is allowed. [prompt] asks for permission first (once per install): only after
  /// the first order (NOT-MOB-1), never at sign-in. The server sends the welcome push when the device registers.
  Future<void> register({bool prompt = false}) {
    _active = true;
    final source = _source;
    if (source is RefreshingDeviceTokenSource) {
      _refresh ??= source.refreshed.listen((device) {
        _pending = _pending.then((_) => _register(() async => device, refresh: true));
      }, onError: (Object _) {});
    }
    return _pending = _pending.then((_) => _register(() => _source.current(prompt: prompt)));
  }

  Future<void> retry() => _active ? register() : Future<void>.value();

  Future<void> _register(Future<RegisterDeviceDto?> Function() getDevice, {bool refresh = false}) async {
    try {
      final device = await getDevice();
      if (device == null || device.fcmToken.isEmpty) return;
      if (refresh && device.fcmToken == _registeredToken) return;
      final previous = _prefs.getString(_key);
      final id = await _repository.register(device);
      await _prefs.setString(_key, id);
      _registeredToken = device.fcmToken;
      if (previous != null && previous != id) await _repository.unregister(previous);
    } on Object {
      // Registration must never prevent sign-in. Retry on the next session/resume.
    }
  }

  void dispose() {
    _active = false;
    unawaited(_refresh?.cancel());
    _refresh = null;
  }

  Future<void> unregister({bool server = true}) {
    dispose();
    return _pending = _pending.then((_) => _unregister(server: server));
  }

  Future<void> _unregister({required bool server}) async {
    try {
      final id = _prefs.getString(_key);
      if (server && id != null) await _repository.unregister(id);
    } on Object {
      // Offline logout still clears the session.
    } finally {
      _registeredToken = null;
      final source = _source;
      if (source is RefreshingDeviceTokenSource) {
        try {
          await source.delete();
        } on Object {
          // Firebase can be unavailable during offline logout.
        }
      }
      try {
        await _prefs.remove(_key);
      } on Object {
        // Account cleanup still runs as part of logout.
      }
    }
  }
}
