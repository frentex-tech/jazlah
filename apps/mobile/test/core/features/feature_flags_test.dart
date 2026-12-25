import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/app/providers.dart';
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

  group('a re-read (app resume, FEATURE_DISABLED)', () {
    Map<String, Object?> settings({required bool wallet}) =>
        clientSettingsJson()
          ..['features'] = {...clientSettingsJson()['features']! as Map<String, Object?>, 'wallet': wallet};

    /// The flags after each of [answers] in turn, on one run of the app.
    Future<List<Set<Feature>>> readAll(List<Object> answers) async {
      var i = 0;
      final http = FakeHttp((_) => answers[i++]);
      final c = ProviderContainer(overrides: [featureMocksProvider.overrideWithValue(false), apiOn(http)]);
      addTearDown(c.dispose);
      c.listen(featureFlagsProvider, (_, _) {});
      final seen = [await c.read(featureFlagsProvider.future)];
      while (seen.length < answers.length) {
        c.read(settingsRefreshProvider.notifier).fire();
        seen.add(await c.read(featureFlagsProvider.future));
      }
      expect(http.requests, hasLength(answers.length));
      return seen;
    }

    test('that fails keeps the last flags, every time', () async {
      final on = settings(wallet: true);
      expect(await readAll([on, notImplemented('X'), notImplemented('X')]), everyElement({Feature.wallet}));
    });

    test('that succeeds applies: a flag turned off goes off and a later failure keeps it off', () async {
      expect(await readAll([settings(wallet: true), settings(wallet: false), notImplemented('X')]), [
        {Feature.wallet},
        isEmpty,
        isEmpty,
      ]);
    });

    test('after a failed first load applies', () async {
      expect(await readAll([notImplemented('X'), settings(wallet: true)]), [
        isEmpty,
        {Feature.wallet},
      ]);
    });
  });

  test('a flag is off while loading', () {
    final c = ProviderContainer(
      overrides: [featureMocksProvider.overrideWithValue(false), apiOn(FakeHttp((_) => {}))],
    );
    addTearDown(c.dispose);
    expect(c.read(featureOnProvider(Feature.wallet)), isFalse);
  });
}
