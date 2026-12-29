import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_riverpod/misc.dart';
import 'package:jazlah/app/providers.dart';
import 'package:jazlah/core/config/env.dart';

/// The v1.1 features the admin turns on (`features.<name>` settings, all off by default).
/// `occasions`, `kitchens` and `adha` are the Part 3 flags (names are a contract); they stay off until the regenerated
/// client carries them in `features`.
enum Feature {
  wallet,
  cancellation,
  complaints,
  charity,
  loyalty,
  campaigns,
  vendorStories,
  ratings,
  content,
  occasions,
  kitchens,
  adha,
  chat,

  /// The Part 4 feed marketplace «سوق الأعلاف» (feed.md §1); the flag name is a contract.
  feed,

  /// Part 5 farm visits and reserved animals (visits.md §1, animals.md); the flag name is a contract.
  visits,
}

/// USE_MOCKS turns every flag on (demos); a seam for tests.
final featureMocksProvider = Provider<bool>((ref) => Env.useMocks);

/// `GET /v1/public/settings/client` on the typed client, as JSON for `features` and `support` (one request for
/// both). A failed re-read (the app came back without a network) keeps the last answer of this run. Empty when none has
/// loaded yet, an answer that doesn't parse included, which means build 4's behaviour.
final FutureProvider<Map<String, dynamic>> clientSettingsJsonProvider = FutureProvider<Map<String, dynamic>>((
  ref,
) async {
  ref.watch(settingsRefreshProvider);
  final last = ref.watch(_lastClientSettingsProvider);
  try {
    return last.json = (await ref.watch(apiProvider).getPublicSettingsApi().publicGetClientSettings()).data!.toJson();
  } on Object {
    return last.json;
  }
});

final _lastClientSettingsProvider = Provider<_LastClientSettings>((_) => _LastClientSettings());

class _LastClientSettings {
  Map<String, dynamic> json = const {};
}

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
