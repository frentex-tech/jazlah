import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/features/loyalty/domain/points.dart';
import 'package:jazlah/features/loyalty/presentation/loyalty_providers.dart';
import 'package:jazlah/features/loyalty/presentation/points_screens.dart';

import '../../helpers/golden_fonts.dart';
import '../../helpers/pump_screen.dart';

void main() {
  setUpAll(loadGoldenFonts);

  for (final lang in ['ar', 'en']) {
    testWidgets(
      'points with the tier bar ($lang)',
      // Text rasterises differently per OS: the goldens are made and checked on Linux (CI).
      skip: !Platform.isLinux,
      (t) async {
        await t.pumpScreen(
          const PointsScreen(),
          overrides: [
            pointsProvider.overrideWith(
              (_) async => const PointsSummary(
                balance: 240,
                valueHalalas: 2400,
                expiringPoints: 0,
                pointsPerRiyal: 1,
                bonuses: {'rating': 20},
                tier: PointsTier(
                  current: 'silver',
                  next: 'gold',
                  pointsToNext: 260,
                  earnedPoints12m: 740,
                  nextThreshold: 1000,
                ),
              ),
            ),
          ],
          flags: {Feature.loyalty},
          prefs: {'locale': lang},
        );
        await t.pumpAndSettle();
        await expectLater(find.byType(MaterialApp), matchesGoldenFile('goldens/points_tier_$lang.png'));
      },
    );
  }
}
