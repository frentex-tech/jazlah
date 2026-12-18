import 'dart:async';

import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:jazla_api/jazla_api.dart';
import 'package:jazlah/core/storage/prefs.dart';
import 'package:jazlah/features/notifications/data/device_token_source.dart';
import 'package:jazlah/l10n/app_localizations.dart';

const _push = MethodChannel('jazlah/push');
const _channel = 'transactional';

class FcmDeviceTokenSource implements RefreshingDeviceTokenSource {
  FcmDeviceTokenSource(
    this._messaging,
    this._prefs, {
    required this.afterFrame,
    required this.appVersion,
    this.platform = RegisterDeviceDtoPlatformEnum.android,
  });

  final FirebaseMessaging _messaging;
  final Prefs _prefs;
  final Future<void> Function() afterFrame;
  final String appVersion;
  final RegisterDeviceDtoPlatformEnum platform;

  @override
  // The backend registers FCM tokens. Keep the token flow while it uses those identifiers.
  // ignore: deprecated_member_use
  Stream<RegisterDeviceDto> get refreshed => _messaging.onTokenRefresh.map(_device);

  @override
  Future<RegisterDeviceDto?> current({bool prompt = false}) async {
    var settings = await _messaging.getNotificationSettings();
    if (prompt &&
        settings.authorizationStatus != AuthorizationStatus.authorized &&
        !_prefs.notificationPermissionRequested) {
      // An authenticated screen can render before the system prompt appears.
      await afterFrame();
      settings = await _messaging.requestPermission();
      await _prefs.markNotificationPermissionRequested();
    }
    if (settings.authorizationStatus != AuthorizationStatus.authorized) return null;
    await _messaging.setAutoInitEnabled(true);
    // Registration needs the FCM token accepted by the current devices endpoint. On iOS this throws until
    // APNs hands over its token; `refreshed` then delivers the first FCM token and registers it.
    // ignore: deprecated_member_use
    final token = await _messaging.getToken();
    return token == null ? null : _device(token);
  }

  @override
  Future<void> delete() async {
    try {
      await _messaging.setAutoInitEnabled(false);
    } finally {
      // Revoke the legacy FCM token that was attached to this account.
      // ignore: deprecated_member_use
      await _messaging.deleteToken();
    }
  }

  RegisterDeviceDto _device(String token) =>
      RegisterDeviceDto(fcmToken: token, platform: platform, appVersion: appVersion);
}

/// FCM on Android and iOS. Android shows foreground alerts through its own channel; iOS lets the system
/// present them.
class FcmPush {
  FcmPush._(this.source);

  final DeviceTokenSource source;
  final _taps = StreamController<Map<String, dynamic>>();
  Stream<Map<String, dynamic>> get taps => _taps.stream;

  /// A missing flavor configuration leaves the default no-op port installed.
  static Future<FcmPush?> start(Prefs prefs) async {
    final ios = defaultTargetPlatform == TargetPlatform.iOS;
    if (kIsWeb || (defaultTargetPlatform != TargetPlatform.android && !ios)) return null;
    // Null when the build has no google-services.json / GoogleService-Info.plist.
    final appVersion = await _push.invokeMethod<String>('configuredAppVersion');
    if (appVersion == null) return null;

    await Firebase.initializeApp();
    final messaging = FirebaseMessaging.instance;
    final push = FcmPush._(
      FcmDeviceTokenSource(
        messaging,
        prefs,
        appVersion: appVersion,
        platform: ios ? RegisterDeviceDtoPlatformEnum.ios : RegisterDeviceDtoPlatformEnum.android,
        afterFrame: () => WidgetsBinding.instance.endOfFrame,
      ),
    );
    FirebaseMessaging.onMessageOpenedApp.listen((message) => push._taps.add(message.data));
    if (ios) {
      await messaging.setForegroundNotificationPresentationOptions(alert: true, badge: true, sound: true);
    } else {
      await _startAndroid(prefs, push);
    }
    final initial = await messaging.getInitialMessage();
    if (initial != null) push._taps.add(initial.data);
    return push;
  }

  static Future<void> _startAndroid(Prefs prefs, FcmPush push) async {
    final platformLanguage = prefs.languageCode ?? WidgetsBinding.instance.platformDispatcher.locale.languageCode;
    final l10n = lookupAppLocalizations(Locale(platformLanguage == 'en' ? 'en' : 'ar'));
    await _push.invokeMethod<void>('createChannel', {'id': _channel, 'name': l10n.settingsOrderNotifications});
    _push.setMethodCallHandler((call) async {
      if (call.method == 'opened') {
        push._taps.add({'route': 'order', 'id': call.arguments});
      }
    });
    FirebaseMessaging.onMessage.listen((message) => unawaited(_show(message)));

    final order = await _push.invokeMethod<String>('takeInitialOrder');
    if (order != null) push._taps.add({'route': 'order', 'id': order});
  }

  static Future<void> _show(RemoteMessage message) async {
    final notification = message.notification;
    if (notification == null) return;
    final id = message.data['id'];
    await _push.invokeMethod<void>('show', {
      'channel': _channel,
      'title': notification.title,
      'body': notification.body,
      if (message.data['route'] == 'order' && id is String && id.isNotEmpty) 'order': id,
    });
  }
}
