import 'package:jazla_api/jazla_api.dart';
import 'package:jazlah/core/errors/api_error.dart';

abstract interface class NotificationsRepository {
  Future<NotificationPageDto> list({String? cursor});
  Future<int> unreadCount();
  Future<void> read(String id);
  Future<void> readAll();
  Future<String> register(RegisterDeviceDto device);
  Future<void> unregister(String deviceId);
}

class ApiNotificationsRepository implements NotificationsRepository {
  ApiNotificationsRepository(JazlaApi api) : _api = api.getCustomerNotificationsApi();
  final CustomerNotificationsApi _api;

  Future<T> _call<T>(Future<T> Function() action) async {
    try {
      return await action();
    } on Object catch (e) {
      throw ApiError.from(e);
    }
  }

  @override
  Future<NotificationPageDto> list({String? cursor}) =>
      _call(() async => (await _api.customerListNotifications(cursor: cursor)).data!);
  @override
  Future<int> unreadCount() => _call(() async => (await _api.customerUnreadNotificationCount()).data!.count.toInt());
  @override
  Future<void> read(String id) => _call(() async {
    await _api.customerReadNotification(id: id);
  });
  @override
  Future<void> readAll() => _call(() async {
    await _api.customerReadAllNotifications();
  });
  @override
  Future<String> register(RegisterDeviceDto device) =>
      _call(() async => (await _api.customerRegisterDevice(registerDeviceDto: device)).data!.id);
  @override
  Future<void> unregister(String deviceId) => _call(() async {
    await _api.customerUnregisterDevice(deviceId: deviceId);
  });
}
