import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/app/shell/main_shell.dart';
import 'package:jazlah/features/home/presentation/home_screen.dart';

import '../../helpers/catalog_fakes.dart';
import '../../helpers/golden_fonts.dart';
import '../../helpers/pump_screen.dart';

/// Photos decode on real threads, so whether they show by capture time varies: the golden fails every
/// photo load and pins the sand placeholders instead.
class _NoPhotos extends CachingAssetBundle {
  @override
  Future<ByteData> load(String key) =>
      key.endsWith('.jpg') ? Future.error(FlutterError('no photos in goldens')) : rootBundle.load(key);
}

void main() {
  setUpAll(loadGoldenFonts);

  for (final lang in ['ar', 'en']) {
    testWidgets(
      'home layout ($lang)',
      // Text rasterises differently per OS: the goldens are made and checked on Linux (CI).
      skip: !Platform.isLinux,
      (t) async {
        await t.pumpScreen(
          DefaultAssetBundle(
            bundle: _NoPhotos(),
            child: const MainShell(location: Routes.home, child: HomeScreen()),
          ),
          overrides: catalogOverrides(FakeCatalog()),
          prefs: {'locale': lang, 'onboardingSeen': true},
        );
        await t.pump(const Duration(seconds: 1)); // feed and the location re-check
        await expectLater(find.byType(MaterialApp), matchesGoldenFile('goldens/home_$lang.png'));
      },
    );
  }
}
