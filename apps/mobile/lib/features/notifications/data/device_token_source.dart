import 'package:jazla_api/jazla_api.dart';
import 'package:jazlah/core/storage/prefs.dart';
import 'package:jazlah/features/notifications/data/notifications_repository.dart';

/// Token acquisition is a port: no Firebase project or permission prompt yet.
// ignore: one_member_abstracts, token acquisition is a replaceable platform port.
abstract interface class DeviceTokenSource {
  Future<RegisterDeviceDto?> current();
}

class NoopDeviceTokenSource implements DeviceTokenSource {
  @override
  Future<RegisterDeviceDto?> current() async => null;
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
  static const _key = 'notifications.deviceId';

  Future<void> register() => _pending = _pending.then((_) async {
    try {
      final device = await _source.current();
      if (device == null || device.fcmToken.isEmpty) return;
      final id = await _repository.register(device);
      await _prefs.setString(_key, id);
    } on Object {
      // Registration must never prevent sign-in. Retry on the next session/resume.
    }
  });

  Future<void> unregister() => _pending = _pending.then((_) async {
    try {
      final id = _prefs.getString(_key);
      if (id != null) await _repository.unregister(id);
    } on Object {
      // Offline logout still clears the session.
    } finally {
      try {
        await _prefs.remove(_key);
      } on Object {
        // Account cleanup still runs as part of logout.
      }
    }
  });
}
