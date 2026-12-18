import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_riverpod/misc.dart';
import 'package:jazlah/app/providers.dart';
import 'package:jazlah/core/config/env.dart';

/// The v1.1 features the admin turns on (`features.<name>` settings, all off by default).
enum Feature { wallet, cancellation, complaints, charity, loyalty, campaigns, vendorStories }

/// USE_MOCKS turns every flag on (demos); a seam for tests.
final featureMocksProvider = Provider<bool>((ref) => Env.useMocks);

/// The flags from `GET /v1/public/settings/client` → `features`. Read from the raw JSON so the app keeps working
/// before and after the generated client knows the field; any failure or a missing flag means off, so a build
/// with every flag off looks like build 4.
final featureFlagsProvider = FutureProvider<Set<Feature>>((ref) async {
  if (ref.watch(featureMocksProvider)) return Feature.values.toSet();
  try {
    final res = await ref.watch(apiProvider).dio.get<Map<String, dynamic>>('/v1/public/settings/client');
    final flags = res.data?['features'];
    if (flags is! Map) return const {};
    return {
      for (final f in Feature.values)
        if (flags[f.name] == true) f,
    };
  } on Object {
    return const {};
  }
});

/// Whether [Feature] is on now; off while the settings load or fail.
final ProviderFamily<bool, Feature> featureOnProvider = Provider.family<bool, Feature>(
  (ref, f) => ref.watch(featureFlagsProvider).value?.contains(f) ?? false,
);
