import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_riverpod/misc.dart';
import 'package:jazlah/app/providers.dart';
import 'package:jazlah/core/config/env.dart';

/// The v1.1 features the admin turns on (`features.<name>` settings, all off by default).
enum Feature { wallet, cancellation, complaints, charity, loyalty, campaigns, vendorStories }

/// USE_MOCKS turns every flag on (demos); a seam for tests.
final featureMocksProvider = Provider<bool>((ref) => Env.useMocks);

/// `GET /v1/public/settings/client` as raw JSON, for the v1.1 fields (`features`, `support`): read raw so the app
/// works before and after the generated client knows them. Empty on any failure, which means build 4's behaviour.
final FutureProvider<Map<String, dynamic>> clientSettingsJsonProvider = FutureProvider<Map<String, dynamic>>((
  ref,
) async {
  try {
    final res = await ref.watch(apiProvider).dio.get<Map<String, dynamic>>('/v1/public/settings/client');
    return res.data ?? const {};
  } on Object {
    return const {};
  }
});

/// The flags in `features`; a missing flag or one that is not `true` is off, so with every flag off the app
/// looks like build 4.
final featureFlagsProvider = FutureProvider<Set<Feature>>((ref) async {
  if (ref.watch(featureMocksProvider)) return Feature.values.toSet();
  final flags = (await ref.watch(clientSettingsJsonProvider.future))['features'];
  if (flags is! Map) return const {};
  return {
    for (final f in Feature.values)
      if (flags[f.name] == true) f,
  };
});

/// Whether [Feature] is on now; off while the settings load or fail.
final ProviderFamily<bool, Feature> featureOnProvider = Provider.family<bool, Feature>(
  (ref, f) => ref.watch(featureFlagsProvider).value?.contains(f) ?? false,
);
