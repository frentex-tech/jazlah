/// Customer-safe projection only. Admin/vendor shipment routes must never be
/// queried from the customer app. Await the customer contract before populating.
class OrderTracking {
  const OrderTracking({this.courierName, this.courierPhone, this.trackingUrl});
  final String? courierName;
  final String? courierPhone;
  final Uri? trackingUrl;
}

/// App-side shape awaiting #108. Media ids retain the planned record shape;
/// resolved assets must come from the eventual authorized customer response.
class FreshnessRecord {
  const FreshnessRecord({
    required this.slaughteredAt,
    this.mediaIds = const [],
    this.vetName,
    this.vetStampMediaId,
    this.assets = const {},
  });
  final DateTime slaughteredAt;
  final List<String> mediaIds;
  final String? vetName;
  final String? vetStampMediaId;
  final Map<String, FreshnessAsset> assets;
}

class FreshnessAsset {
  const FreshnessAsset({required this.url, this.isVideo = false});
  final Uri url;
  final bool isVideo;
}

bool safeTrackingUrl(Uri uri) => uri.scheme == 'https' && uri.host.isNotEmpty && uri.userInfo.isEmpty;
