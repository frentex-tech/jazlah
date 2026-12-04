/// Customer-safe projection only. Admin/vendor shipment routes must never be
/// queried from the customer app. Await the customer contract before populating.
class OrderTracking {
  const OrderTracking({this.courierName, this.courierPhone, this.trackingUrl});
  final String? courierName;
  final String? courierPhone;
  final Uri? trackingUrl;
}

/// Freshness proof returned with the authorized customer order detail.
class FreshnessRecord {
  const FreshnessRecord({required this.slaughteredAt, this.media = const [], this.vetName, this.vetStampUrl});

  final DateTime slaughteredAt;
  final List<FreshnessAsset> media;
  final String? vetName;
  final Uri? vetStampUrl;
}

class FreshnessAsset {
  const FreshnessAsset({required this.url, this.isVideo = false});
  final Uri url;
  final bool isVideo;
}

bool safeTrackingUrl(Uri uri) => uri.scheme == 'https' && uri.host.isNotEmpty && uri.userInfo.isEmpty;
