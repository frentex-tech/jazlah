import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/core/features/feature_flags.dart';

import '../../helpers/fake_api.dart';

void main() {
  Future<Set<Feature>> read(Object? Function(dynamic) body) async {
    final c = ProviderContainer(
      overrides: [featureMocksProvider.overrideWithValue(false), apiOn(FakeHttp((r) => body(r)))],
    );
    addTearDown(c.dispose);
    return c.read(featureFlagsProvider.future);
  }

  test('reads the flags that are true', () async {
    expect(
      await read(
        (_) => clientSettingsJson()
          ..['features'] = {
            ...clientSettingsJson()['features']! as Map<String, Object?>,
            'wallet': true,
            'loyalty': true,
            'unknown': true,
          },
      ),
      {Feature.wallet, Feature.loyalty},
    );
  });

  test('no features field, an error or a 501: every flag off', () async {
    expect(await read((_) => {'minOrderHalalas': 1}), isEmpty);
    expect(await read((_) => notImplemented('X')), isEmpty);
    expect(await read((_) => {'features': 'bad'}), isEmpty);
  });

  test('a flag is off while loading', () {
    final c = ProviderContainer(
      overrides: [featureMocksProvider.overrideWithValue(false), apiOn(FakeHttp((_) => {}))],
    );
    addTearDown(c.dispose);
    expect(c.read(featureOnProvider(Feature.wallet)), isFalse);
  });
}
