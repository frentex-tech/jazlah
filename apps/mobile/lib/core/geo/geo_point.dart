import 'package:flutter/foundation.dart';

/// A point in WGS84 degrees.
@immutable
class GeoPoint {
  const GeoPoint(this.latitude, this.longitude);

  final double latitude;
  final double longitude;

  /// Central Makkah, by the Haram: where the map opens without a location, so the first
  /// pin lands inside a served zone of a business target city instead of an uncovered one.
  static const makkah = GeoPoint(21.4225, 39.8262);

  @override
  bool operator ==(Object other) => other is GeoPoint && other.latitude == latitude && other.longitude == longitude;

  @override
  int get hashCode => Object.hash(latitude, longitude);
}
