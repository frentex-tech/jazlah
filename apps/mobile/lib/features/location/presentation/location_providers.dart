import 'dart:convert';

import 'package:flutter/foundation.dart';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_riverpod/misc.dart';

import 'package:jazlah/app/providers.dart';
import 'package:jazlah/core/config/env.dart';
import 'package:jazlah/features/location/data/location_repositories.dart';
import 'package:jazlah/features/location/domain/location.dart';

final deviceLocationProvider = Provider<DeviceLocation>(
  (ref) => Env.useMocks ? MockDeviceLocation() : GeolocatorDeviceLocation(),
);

/// Google with a Maps key; sample places for mocks and dev; nothing (manual entry) in a real build
/// that is missing the key.
final geocoderProvider = Provider<Geocoder>((ref) {
  final env = ref.watch(envProvider);
  if (Env.googleMapsApiKey.isNotEmpty && !Env.useMocks) return GoogleGeocoder(Env.googleMapsApiKey);
  if (env.allowsFakeGeocoding) return MockGeocoder();
  debugPrint('GOOGLE_MAPS_API_KEY is missing: addresses are typed by hand (see config/README.md)');
  return NoKeyGeocoder();
});

final coverageRepositoryProvider = Provider<CoverageRepository>(
  (ref) => Env.useMocks ? MockCoverageRepository() : ApiCoverageRepository(ref.watch(apiProvider)),
);

/// The cities served today (`GET /v1/public/coverage/cities`), in the given language.
final FutureProviderFamily<List<String>, String> servedCitiesProvider = FutureProvider.autoDispose
    .family<List<String>, String>((ref, language) => ref.watch(coverageRepositoryProvider).cities(language));

/// Where the map goes when a served city is picked: a point inside its seeded zone.
/// shortcut: the cities route names a city without a point, so the app keeps the centres of the ones it
/// knows and a city outside this list gets no chip; drop it when the route returns each centre (#373).
const Map<String, GeoPoint> cityCentres = {
  'مكة المكرمة': GeoPoint.makkah,
  'Makkah': GeoPoint.makkah,
  'الطائف': GeoPoint(21.2703, 40.4158),
  'Taif': GeoPoint(21.2703, 40.4158),
  'الرياض': GeoPoint(24.7136, 46.6753),
  'Riyadh': GeoPoint(24.7136, 46.6753),
  'جدة': GeoPoint(21.5433, 39.1728),
  'Jeddah': GeoPoint(21.5433, 39.1728),
  'الدمام': GeoPoint(26.4207, 50.0888),
  'Dammam': GeoPoint(26.4207, 50.0888),
};

final selectedLocationProvider = NotifierProvider<SelectedLocationController, SelectedLocation?>(
  SelectedLocationController.new,
);

class SelectedLocationController extends Notifier<SelectedLocation?> {
  static const _key = 'location.selected';

  @override
  SelectedLocation? build() {
    final raw = ref.watch(prefsProvider).getString(_key);
    if (raw == null) return null;
    try {
      return SelectedLocation.fromJson(jsonDecode(raw) as Map<String, dynamic>);
    } on Object {
      return null;
    }
  }

  Future<void> select(SelectedLocation location) async {
    await ref.read(prefsProvider).setString(_key, jsonEncode(location.toJson()));
    state = location;
  }

  /// Zones change on the server (coverage.md): ask again on start-up and resume. A failed check keeps
  /// the last answer.
  Future<void> recheck() async {
    final current = state;
    if (current == null) return;
    try {
      final coverage = await ref.read(coverageRepositoryProvider).check(current.point);
      if (state != current || coverage.covered == current.covered) return;
      await select(SelectedLocation(point: current.point, line: current.line, covered: coverage.covered));
    } on Object {
      return;
    }
  }
}
