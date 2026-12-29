import 'package:jazla_api/jazla_api.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/features/notifications/domain/app_notification.dart';

abstract interface class NotificationsRepository {
  Future<NotificationsPage> list({String? cursor});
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
  Future<NotificationsPage> list({String? cursor}) => _call(() async {
    final page = (await _api.customerListNotifications(cursor: cursor)).data!;
    return (items: [for (final n in page.items) notificationFrom(n)], nextCursor: page.nextCursor);
  });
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

AppNotification notificationFrom(NotificationResponseDto n) => AppNotification(
  id: n.id,
  titleAr: n.titleAr,
  titleEn: n.titleEn,
  bodyAr: n.bodyAr,
  bodyEn: n.bodyEn,
  route: switch (n.data.route) {
    NotificationDataDtoRouteEnum.order => 'order',
    NotificationDataDtoRouteEnum.charity => 'charity',
    NotificationDataDtoRouteEnum.occasion => 'occasion',
    NotificationDataDtoRouteEnum.feedListing => 'feed_listing',
    NotificationDataDtoRouteEnum.feedBuyRequest => 'feed_buy_request',
    NotificationDataDtoRouteEnum.feedSeller => 'feed_seller',
    NotificationDataDtoRouteEnum.feed => 'feed',
    NotificationDataDtoRouteEnum.visit => 'visit',
    NotificationDataDtoRouteEnum.animal => 'animal',
    _ => null,
  },
  targetId: n.data.id,
  conversationId: n.data.conversationId,
  readAt: n.readAt,
  createdAt: n.createdAt,
);
